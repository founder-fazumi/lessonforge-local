import path from "node:path";
import PptxGenJS from "pptxgenjs";
import { resolveLabel } from "@/lib/config/localization";
import type {
  Artifact,
  GenerationMetadata,
  StructuredLesson,
  UploadedAsset,
} from "@/lib/schemas/domain";
import {
  getFileSize,
  getJobOutputsDir,
  toRepoRelative,
} from "@/lib/server/storage/fs";
import {
  buildTemplatePayload,
  readPayloadImages,
  readPayloadList,
  readPayloadString,
} from "@/lib/server/templates/build-template-payload";
import { loadPresentationTemplate } from "@/lib/server/templates/load-template";
import { slugify } from "@/lib/utils/text";

type ThemeConfig = Awaited<ReturnType<typeof loadPresentationTemplate>>["theme"];

function addSlideChrome(slide: PptxGenJS.Slide, theme: ThemeConfig): void {
  slide.background = { color: theme.background.replace("#", "") };
  slide.addShape("rect", {
    x: 0,
    y: 0,
    w: 13.333,
    h: 0.25,
    fill: { color: theme.primary.replace("#", "") },
    line: { color: theme.primary.replace("#", "") },
  });
  slide.addShape("roundRect", {
    x: 11.25,
    y: 6.6,
    w: 1.6,
    h: 0.45,
    fill: { color: theme.accent.replace("#", "") },
    line: { color: theme.accent.replace("#", "") },
  });
  slide.addText("lessonforge-local", {
    x: 11.35,
    y: 6.72,
    w: 1.35,
    h: 0.18,
    color: theme.background.replace("#", ""),
    fontSize: 10,
    bold: true,
    fontFace: theme.bodyFont,
    align: "center",
  });
}

function addTitle(
  slide: PptxGenJS.Slide,
  theme: ThemeConfig,
  text: string,
): void {
  slide.addText(text, {
    x: 0.8,
    y: 0.7,
    w: 8.9,
    h: 0.55,
    fontFace: theme.headingFont,
    fontSize: 24,
    bold: true,
    color: theme.text.replace("#", ""),
  });
}

export async function generatePresentationPptx(args: {
  jobId: string;
  metadata: GenerationMetadata;
  lesson: StructuredLesson;
  uploads: UploadedAsset[];
}): Promise<Artifact> {
  const { jobId, metadata, lesson, uploads } = args;
  const template = await loadPresentationTemplate(metadata.presentationStyle);
  const payload = buildTemplatePayload({ metadata, lesson, uploads });
  const pptx = new PptxGenJS();

  pptx.layout = "LAYOUT_WIDE";
  pptx.author = "lessonforge-local";
  pptx.company = "lessonforge-local";
  pptx.subject = metadata.subject;
  pptx.title = metadata.lessonTitle;

  for (const slideTemplate of template.slides) {
    const slide = pptx.addSlide();
    addSlideChrome(slide, template.theme);

    const title = resolveLabel(
      metadata.outputLanguage,
      slideTemplate.titleKey as Parameters<typeof resolveLabel>[1],
    );
    addTitle(slide, template.theme, title);

    if (slideTemplate.type === "hero") {
      slide.addText(readPayloadString(payload, slideTemplate.payloadKey), {
        x: 0.8,
        y: 1.75,
        w: 7.8,
        h: 1.2,
        fontFace: template.theme.headingFont,
        fontSize: 28,
        bold: true,
        color: template.theme.primary.replace("#", ""),
      });
      slide.addText(
        readPayloadString(payload, slideTemplate.subtitlePayloadKey ?? ""),
        {
          x: 0.8,
          y: 3.15,
          w: 7.8,
          h: 0.7,
          fontFace: template.theme.bodyFont,
          fontSize: 15,
          color: template.theme.muted.replace("#", ""),
        },
      );
      slide.addShape("roundRect", {
        x: 8.85,
        y: 1.45,
        w: 3.2,
        h: 3.45,
        fill: { color: template.theme.panel.replace("#", "") },
        line: { color: template.theme.accent.replace("#", "") },
      });
      slide.addText(readPayloadString(payload, "summary"), {
        x: 9.15,
        y: 1.82,
        w: 2.6,
        h: 2.5,
        fontFace: template.theme.bodyFont,
        fontSize: 16,
        color: template.theme.text.replace("#", ""),
        valign: "middle",
      });
      continue;
    }

    if (slideTemplate.type === "paragraph") {
      slide.addShape("roundRect", {
        x: 0.8,
        y: 1.55,
        w: 11.7,
        h: 4.9,
        fill: { color: template.theme.surface.replace("#", "") },
        line: { color: template.theme.panel.replace("#", "") },
      });
      slide.addText(readPayloadString(payload, slideTemplate.payloadKey), {
        x: 1.05,
        y: 1.9,
        w: 11.1,
        h: 4.1,
        fontFace: template.theme.bodyFont,
        fontSize: 18,
        color: template.theme.text.replace("#", ""),
        valign: "middle",
      });
      continue;
    }

    if (slideTemplate.type === "bullets") {
      const items = readPayloadList(payload, slideTemplate.payloadKey);
      slide.addShape("roundRect", {
        x: 0.8,
        y: 1.55,
        w: 11.7,
        h: 4.9,
        fill: { color: template.theme.surface.replace("#", "") },
        line: { color: template.theme.panel.replace("#", "") },
      });
      slide.addText(
        (items.length > 0 ? items : ["No content was detected for this section."])
          .map((item) => `• ${item}`)
          .join("\n"),
        {
          x: 1.1,
          y: 1.9,
          w: 10.9,
          h: 4.0,
          fontFace: template.theme.bodyFont,
          fontSize: 18,
          color: template.theme.text.replace("#", ""),
          valign: "middle",
        },
      );
      continue;
    }

    const images = readPayloadImages(payload, slideTemplate.payloadKey);
    if (images.length === 0) {
      slide.addText("No lesson snapshots were selected for this run.", {
        x: 1.0,
        y: 2.3,
        w: 11,
        h: 1,
        fontFace: template.theme.bodyFont,
        fontSize: 18,
        color: template.theme.muted.replace("#", ""),
        align: "center",
      });
      continue;
    }

    images.slice(0, 4).forEach((image, index) => {
      const column = index % 2;
      const row = Math.floor(index / 2);
      const x = 0.9 + column * 6.05;
      const y = 1.7 + row * 2.35;

      slide.addShape("roundRect", {
        x,
        y,
        w: 5.4,
        h: 1.9,
        fill: { color: template.theme.surface.replace("#", "") },
        line: { color: template.theme.panel.replace("#", "") },
      });
      slide.addImage({
        path: image.path,
        x: x + 0.1,
        y: y + 0.1,
        w: 3.0,
        h: 1.7,
      });
      slide.addText(image.caption, {
        x: x + 3.25,
        y: y + 0.18,
        w: 1.95,
        h: 1.45,
        fontFace: template.theme.bodyFont,
        fontSize: 12,
        color: template.theme.text.replace("#", ""),
        valign: "middle",
      });
    });
  }

  const fileName = `${slugify(metadata.lessonTitle)}-presentation.pptx`;
  const absolutePath = path.join(getJobOutputsDir(jobId), fileName);

  await pptx.writeFile({ fileName: absolutePath });

  return {
    kind: "presentation",
    fileName,
    relativePath: toRepoRelative(absolutePath),
    downloadPath: `/api/jobs/${jobId}/download/presentation`,
    sizeBytes: await getFileSize(absolutePath),
    generatedAt: new Date().toISOString(),
  };
}
