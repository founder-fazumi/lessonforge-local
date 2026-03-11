import { promises as fs } from "node:fs";
import path from "node:path";
import { Document, HeadingLevel, Packer, Paragraph, TextRun } from "docx";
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
import { buildTemplatePayload, readPayloadList } from "@/lib/server/templates/build-template-payload";
import { loadWorksheetTemplate } from "@/lib/server/templates/load-template";
import { slugify } from "@/lib/utils/text";

function heading(text: string): Paragraph {
  return new Paragraph({
    text,
    heading: HeadingLevel.HEADING_1,
    spacing: { before: 220, after: 100 },
  });
}

function bullet(text: string): Paragraph {
  return new Paragraph({
    text,
    bullet: { level: 0 },
    spacing: { after: 80 },
  });
}

export async function generateWorksheetDocx(args: {
  jobId: string;
  metadata: GenerationMetadata;
  lesson: StructuredLesson;
  uploads: UploadedAsset[];
}): Promise<Artifact> {
  const { jobId, metadata, lesson, uploads } = args;
  const template = await loadWorksheetTemplate();
  const payload = buildTemplatePayload({ metadata, lesson, uploads });
  const accentColor = template.accentColor.replace("#", "");
  const children: Paragraph[] = [
    new Paragraph({
      heading: HeadingLevel.TITLE,
      spacing: { after: 140 },
      children: [
        new TextRun({
          text: `${metadata.lessonTitle} - ${resolveLabel(metadata.outputLanguage, "worksheetTitle")}`,
          bold: true,
          color: accentColor,
        }),
      ],
    }),
    new Paragraph({
      text: lesson.summary,
      spacing: { after: 140 },
    }),
  ];

  for (const section of template.sections) {
    children.push(
      heading(
        resolveLabel(
          metadata.outputLanguage,
          section.headingKey as Parameters<typeof resolveLabel>[1],
        ),
      ),
    );

    const items = readPayloadList(payload, section.payloadKey);
    if (items.length === 0) {
      children.push(bullet("Complete a task based on the lesson content."));
      continue;
    }

    for (const item of items) {
      children.push(bullet(item));
    }
  }

  const document = new Document({
    sections: [{ children }],
  });

  const buffer = await Packer.toBuffer(document);
  const fileName = `${slugify(metadata.lessonTitle)}-worksheet.docx`;
  const absolutePath = path.join(getJobOutputsDir(jobId), fileName);

  await fs.writeFile(absolutePath, buffer);

  return {
    kind: "worksheet",
    fileName,
    relativePath: toRepoRelative(absolutePath),
    downloadPath: `/api/jobs/${jobId}/download/worksheet`,
    sizeBytes: await getFileSize(absolutePath),
    generatedAt: new Date().toISOString(),
  };
}
