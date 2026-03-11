import { z } from "zod";

export const blockTemplateSchema = z.object({
  id: z.string().min(1),
  headingKey: z.string().min(1),
  payloadKey: z.string().min(1),
  type: z.enum(["paragraph", "bullets", "numbered"]),
});

export const infoFieldTemplateSchema = z.object({
  labelKey: z.string().min(1),
  payloadKey: z.string().min(1),
});

export const docxTemplateSchema = z.object({
  id: z.string().min(1),
  displayName: z.string().min(1),
  accentColor: z.string().min(3),
  titlePayloadKey: z.string().min(1),
  summaryPayloadKey: z.string().min(1),
  infoFields: z.array(infoFieldTemplateSchema).min(1),
  sections: z.array(blockTemplateSchema).min(1),
});

export const presentationThemeSchema = z.object({
  background: z.string().min(3),
  surface: z.string().min(3),
  panel: z.string().min(3),
  primary: z.string().min(3),
  accent: z.string().min(3),
  text: z.string().min(3),
  muted: z.string().min(3),
  headingFont: z.string().min(1),
  bodyFont: z.string().min(1),
});

export const presentationSlideTemplateSchema = z.object({
  id: z.string().min(1),
  type: z.enum(["hero", "bullets", "paragraph", "image-grid"]),
  titleKey: z.string().min(1),
  payloadKey: z.string().min(1),
  subtitlePayloadKey: z.string().optional(),
});

export const presentationTemplateSchema = z.object({
  id: z.string().min(1),
  displayName: z.string().min(1),
  theme: presentationThemeSchema,
  slides: z.array(presentationSlideTemplateSchema).min(1),
});

export type BlockTemplate = z.infer<typeof blockTemplateSchema>;
export type DocxTemplate = z.infer<typeof docxTemplateSchema>;
export type PresentationSlideTemplate = z.infer<
  typeof presentationSlideTemplateSchema
>;
export type PresentationTemplate = z.infer<typeof presentationTemplateSchema>;
