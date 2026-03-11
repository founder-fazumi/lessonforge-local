import path from "node:path";
import type { PresentationStyle } from "@/lib/schemas/domain";
import {
  docxTemplateSchema,
  presentationTemplateSchema,
  type DocxTemplate,
  type PresentationTemplate,
} from "@/lib/schemas/templates";
import { readJsonFile, templatesDir } from "@/lib/server/storage/fs";

export async function loadLessonPlanTemplate(): Promise<DocxTemplate> {
  const templatePath = path.join(
    templatesDir,
    "docx",
    "starter-lesson-plan.template.json",
  );

  return docxTemplateSchema.parse(await readJsonFile(templatePath));
}

export async function loadWorksheetTemplate(): Promise<DocxTemplate> {
  const templatePath = path.join(
    templatesDir,
    "worksheet",
    "starter-worksheet.template.json",
  );

  return docxTemplateSchema.parse(await readJsonFile(templatePath));
}

export async function loadPresentationTemplate(
  style: PresentationStyle,
): Promise<PresentationTemplate> {
  const fileName = `${style}.template.json`;
  const templatePath = path.join(templatesDir, "pptx", fileName);

  return presentationTemplateSchema.parse(await readJsonFile(templatePath));
}
