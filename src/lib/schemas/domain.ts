import { z } from "zod";

export const sourceTypeSchema = z.enum([
  "student-book",
  "workbook",
  "teacher-book",
  "other",
]);

export const outputLanguageSchema = z.enum([
  "english",
  "arabic",
  "bilingual",
]);

export const presentationStyleSchema = z.enum([
  "chalkboard",
  "atlas",
  "sunrise",
]);

export const artifactKindSchema = z.enum([
  "lessonPlan",
  "presentation",
  "worksheet",
]);

export const jobStatusSchema = z.enum([
  "queued",
  "processing",
  "completed",
  "failed",
]);

export const jobStageSchema = z.enum([
  "queued",
  "saving-uploads",
  "ocr",
  "parsing",
  "generating-lesson-plan",
  "generating-presentation",
  "generating-worksheet",
  "completed",
  "failed",
]);

export const lessonSectionKeySchema = z.enum([
  "topic",
  "objectives",
  "vocabulary",
  "readingText",
  "grammarFocus",
  "exercises",
  "questions",
  "homework",
  "extension",
]);

export const generationMetadataSchema = z.object({
  subject: z.string().trim().min(1).max(120),
  gradeOrYear: z.string().trim().min(1).max(80),
  unit: z.string().trim().min(1).max(120),
  lessonTitle: z.string().trim().min(1).max(160),
  durationMinutes: z.number().int().min(15).max(240),
  learningObjectives: z.array(z.string().trim().min(1)).min(1).max(10),
  outputLanguage: outputLanguageSchema,
  includeWorksheet: z.boolean(),
  presentationStyle: presentationStyleSchema,
});

export const uploadedAssetSchema = z.object({
  id: z.string().min(1),
  sourceType: sourceTypeSchema,
  originalName: z.string().min(1),
  storedName: z.string().min(1),
  mimeType: z.string().min(1),
  relativePath: z.string().min(1),
  sizeBytes: z.number().nonnegative(),
});

export const lessonEvidenceSchema = z.object({
  uploadId: z.string().min(1),
  sourceType: sourceTypeSchema,
  pageNumber: z.number().int().min(1),
  excerpt: z.string().min(1),
  originalName: z.string().min(1),
});

export const extractedPageSchema = z.object({
  id: z.string().min(1),
  uploadId: z.string().min(1),
  sourceType: sourceTypeSchema,
  originalName: z.string().min(1),
  relativePath: z.string().min(1),
  pageNumber: z.number().int().min(1),
  rawText: z.string(),
  cleanedText: z.string(),
  confidence: z.number().min(0).max(100),
  highlights: z.array(z.string()),
});

export const structuredLessonSchema = z.object({
  title: z.string().min(1),
  topic: z.string().min(1),
  summary: z.string().min(1),
  objectives: z.array(z.string()).min(1),
  materials: z.array(z.string()).min(1),
  vocabulary: z.array(z.string()),
  readingText: z.string(),
  grammarFocus: z.array(z.string()),
  exercises: z.array(z.string()),
  questions: z.array(z.string()),
  homework: z.array(z.string()),
  extension: z.array(z.string()),
  warmUp: z.string().min(1),
  instructionSummary: z.string().min(1),
  teachingSteps: z.array(z.string()).min(1),
  guidedPractice: z.array(z.string()).min(1),
  independentPractice: z.array(z.string()).min(1),
  assessment: z.array(z.string()).min(1),
  differentiation: z.array(z.string()).min(1),
  teacherNotes: z.array(z.string()).min(1),
  wrapUpPrompts: z.array(z.string()).min(1),
  sectionEvidence: z.record(z.string(), z.array(lessonEvidenceSchema)),
  selectedImageIds: z.array(z.string()),
});

export const artifactSchema = z.object({
  kind: artifactKindSchema,
  fileName: z.string().min(1),
  relativePath: z.string().min(1),
  downloadPath: z.string().min(1),
  sizeBytes: z.number().nonnegative(),
  generatedAt: z.string().min(1),
});

export const jobRecordSchema = z.object({
  id: z.string().min(1),
  status: jobStatusSchema,
  stage: jobStageSchema,
  progress: z.number().min(0).max(100),
  message: z.string().optional(),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
  completedAt: z.string().optional(),
  metadata: generationMetadataSchema,
  uploads: z.array(uploadedAssetSchema),
  extractedPages: z.array(extractedPageSchema),
  lesson: structuredLessonSchema.nullable(),
  artifacts: z.object({
    lessonPlan: artifactSchema.nullable(),
    presentation: artifactSchema.nullable(),
    worksheet: artifactSchema.nullable(),
  }),
  error: z.string().optional(),
});

export type Artifact = z.infer<typeof artifactSchema>;
export type ArtifactKind = z.infer<typeof artifactKindSchema>;
export type ExtractedPage = z.infer<typeof extractedPageSchema>;
export type GenerationMetadata = z.infer<typeof generationMetadataSchema>;
export type JobRecord = z.infer<typeof jobRecordSchema>;
export type JobStage = z.infer<typeof jobStageSchema>;
export type JobStatus = z.infer<typeof jobStatusSchema>;
export type LessonEvidence = z.infer<typeof lessonEvidenceSchema>;
export type LessonSectionKey = z.infer<typeof lessonSectionKeySchema>;
export type OutputLanguage = z.infer<typeof outputLanguageSchema>;
export type PresentationStyle = z.infer<typeof presentationStyleSchema>;
export type SourceType = z.infer<typeof sourceTypeSchema>;
export type StructuredLesson = z.infer<typeof structuredLessonSchema>;
export type UploadedAsset = z.infer<typeof uploadedAssetSchema>;
