import { promises as fs } from "node:fs";
import path from "node:path";
import {
  BorderStyle,
  Document,
  HeadingLevel,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from "docx";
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
import { buildTemplatePayload, readPayloadList, readPayloadString } from "@/lib/server/templates/build-template-payload";
import { loadLessonPlanTemplate } from "@/lib/server/templates/load-template";
import { slugify } from "@/lib/utils/text";

function createHeading(text: string): Paragraph {
  return new Paragraph({
    text,
    heading: HeadingLevel.HEADING_1,
    spacing: { before: 220, after: 120 },
  });
}

function createParagraph(text: string): Paragraph {
  return new Paragraph({
    text,
    spacing: { after: 120 },
  });
}

function createBulletParagraph(text: string): Paragraph {
  return new Paragraph({
    text,
    bullet: { level: 0 },
    spacing: { after: 80 },
  });
}

function createInfoTable(
  metadata: GenerationMetadata,
  language: GenerationMetadata["outputLanguage"],
): Table {
  const rows: Array<[Parameters<typeof resolveLabel>[1], string]> = [
    ["subject", metadata.subject],
    ["gradeOrYear", metadata.gradeOrYear],
    ["unit", metadata.unit],
    ["duration", `${metadata.durationMinutes} min`],
    [
      "language",
      language === "bilingual"
        ? "English / Arabic"
        : language === "arabic"
          ? "Arabic"
          : "English",
    ],
  ];

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: rows.map(
      ([labelKey, value]) =>
        new TableRow({
          children: [
            new TableCell({
              width: { size: 30, type: WidthType.PERCENTAGE },
              children: [
                new Paragraph({
                  children: [
                    new TextRun({
                      text: resolveLabel(language, labelKey),
                      bold: true,
                    }),
                  ],
                }),
              ],
            }),
            new TableCell({
              width: { size: 70, type: WidthType.PERCENTAGE },
              children: [new Paragraph(value)],
            }),
          ],
        }),
    ),
    borders: {
      top: { style: BorderStyle.SINGLE, size: 1, color: "C7D2FE" },
      bottom: { style: BorderStyle.SINGLE, size: 1, color: "C7D2FE" },
      left: { style: BorderStyle.SINGLE, size: 1, color: "C7D2FE" },
      right: { style: BorderStyle.SINGLE, size: 1, color: "C7D2FE" },
      insideHorizontal: { style: BorderStyle.SINGLE, size: 1, color: "E2E8F0" },
      insideVertical: { style: BorderStyle.SINGLE, size: 1, color: "E2E8F0" },
    },
  });
}

export async function generateLessonPlanDocx(args: {
  jobId: string;
  metadata: GenerationMetadata;
  lesson: StructuredLesson;
  uploads: UploadedAsset[];
}): Promise<Artifact> {
  const { jobId, metadata, lesson, uploads } = args;
  const template = await loadLessonPlanTemplate();
  const payload = buildTemplatePayload({ metadata, lesson, uploads });
  const accentColor = template.accentColor.replace("#", "");
  const children: Array<Paragraph | Table> = [
    new Paragraph({
      heading: HeadingLevel.TITLE,
      spacing: { after: 140 },
      children: [
        new TextRun({
          text: readPayloadString(payload, template.titlePayloadKey),
          bold: true,
          color: accentColor,
        }),
      ],
    }),
    createParagraph(readPayloadString(payload, template.summaryPayloadKey)),
    createHeading(resolveLabel(metadata.outputLanguage, "lessonInformation")),
    createInfoTable(metadata, metadata.outputLanguage),
  ];

  for (const section of template.sections) {
    children.push(
      createHeading(
        resolveLabel(
          metadata.outputLanguage,
          section.headingKey as Parameters<typeof resolveLabel>[1],
        ),
      ),
    );

    if (section.type === "paragraph") {
      children.push(createParagraph(readPayloadString(payload, section.payloadKey)));
      continue;
    }

    const items = readPayloadList(payload, section.payloadKey);
    const renderedItems =
      section.type === "numbered"
        ? items.map((item, index) => `${index + 1}. ${item}`)
        : items;

    if (renderedItems.length === 0) {
      children.push(createParagraph("No content was detected for this section."));
      continue;
    }

    for (const item of renderedItems) {
      children.push(createBulletParagraph(item));
    }
  }

  const document = new Document({
    sections: [{ children }],
  });

  const buffer = await Packer.toBuffer(document);
  const fileName = `${slugify(metadata.lessonTitle)}-lesson-plan.docx`;
  const absolutePath = path.join(getJobOutputsDir(jobId), fileName);

  await fs.writeFile(absolutePath, buffer);

  return {
    kind: "lessonPlan",
    fileName,
    relativePath: toRepoRelative(absolutePath),
    downloadPath: `/api/jobs/${jobId}/download/lessonPlan`,
    sizeBytes: await getFileSize(absolutePath),
    generatedAt: new Date().toISOString(),
  };
}
