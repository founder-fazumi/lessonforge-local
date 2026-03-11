import { resolveSourceLabel } from "@/lib/config/localization";
import type {
  GenerationMetadata,
  StructuredLesson,
  UploadedAsset,
} from "@/lib/schemas/domain";
import { resolveRepoPath } from "@/lib/server/storage/fs";
import { formatDuration } from "@/lib/utils/format";
import { dedupeList } from "@/lib/utils/text";

export type TemplateImagePayload = {
  path: string;
  caption: string;
};

export type TemplatePayloadValue =
  | string
  | string[]
  | TemplateImagePayload[];

export type TemplatePayload = Record<string, TemplatePayloadValue>;

function buildWorksheetVocabularyTasks(lesson: StructuredLesson): string[] {
  if (lesson.vocabulary.length === 0) {
    return [`Write three words that describe ${lesson.topic}.`];
  }

  return lesson.vocabulary
    .slice(0, 5)
    .map((term) => `Use "${term}" in a sentence about the lesson.`);
}

function buildWorksheetGrammarTasks(lesson: StructuredLesson): string[] {
  if (lesson.grammarFocus.length === 0) {
    return ["Rewrite one idea from the lesson using the target language pattern."];
  }

  return lesson.grammarFocus
    .slice(0, 3)
    .map((focus) => `Write two examples that show ${focus}.`);
}

export function buildTemplatePayload(args: {
  metadata: GenerationMetadata;
  lesson: StructuredLesson;
  uploads: UploadedAsset[];
}): TemplatePayload {
  const { metadata, lesson, uploads } = args;
  const selectedImages = uploads
    .filter((upload) => lesson.selectedImageIds.includes(upload.id))
    .map((upload) => ({
      path: resolveRepoPath(upload.relativePath),
      caption: `${resolveSourceLabel(metadata.outputLanguage, upload.sourceType)} - ${upload.originalName}`,
    }));

  const sourceTrace = uploads.map(
    (upload) =>
      `${resolveSourceLabel(metadata.outputLanguage, upload.sourceType)}: ${upload.originalName}`,
  );

  const practiceTasks = dedupeList([
    ...lesson.guidedPractice,
    ...lesson.independentPractice,
  ]);

  return {
    lessonTitle: metadata.lessonTitle,
    lessonSubheading: `${metadata.subject} | ${metadata.gradeOrYear} | ${metadata.unit}`,
    summary: lesson.summary,
    subject: metadata.subject,
    gradeOrYear: metadata.gradeOrYear,
    unit: metadata.unit,
    duration: formatDuration(metadata.durationMinutes),
    language:
      metadata.outputLanguage === "bilingual"
        ? "English / Arabic"
        : metadata.outputLanguage === "arabic"
          ? "Arabic"
          : "English",
    objectives: lesson.objectives,
    materials: lesson.materials,
    warmUp: lesson.warmUp,
    teachingSteps: lesson.teachingSteps,
    guidedPractice: lesson.guidedPractice,
    independentPractice: lesson.independentPractice,
    assessment: lesson.assessment,
    differentiation: lesson.differentiation,
    homework: lesson.homework,
    teacherNotes: lesson.teacherNotes,
    vocabulary: lesson.vocabulary,
    instructionSummary: lesson.instructionSummary,
    practiceTasks,
    wrapUpPrompts: lesson.wrapUpPrompts,
    readingText: lesson.readingText || lesson.summary,
    grammarFocus: lesson.grammarFocus,
    questions: lesson.questions,
    extension: lesson.extension,
    sourceTrace,
    selectedImages,
    vocabularyTasks: buildWorksheetVocabularyTasks(lesson),
    comprehensionQuestions:
      lesson.questions.length > 0
        ? lesson.questions.slice(0, 5)
        : [`What is the main idea of ${lesson.topic}?`],
    grammarTasks: buildWorksheetGrammarTasks(lesson),
    extensionTasks: lesson.extension,
  };
}

export function readPayloadString(
  payload: TemplatePayload,
  key: string,
): string {
  const value = payload[key];
  return typeof value === "string" ? value : "";
}

export function readPayloadList(
  payload: TemplatePayload,
  key: string,
): string[] {
  const value = payload[key];
  if (!Array.isArray(value)) {
    return [];
  }

  return typeof value[0] === "string" ? (value as string[]) : [];
}

export function readPayloadImages(
  payload: TemplatePayload,
  key: string,
): TemplateImagePayload[] {
  const value = payload[key];
  if (!Array.isArray(value)) {
    return [];
  }

  return value.length === 0 || typeof value[0] !== "string"
    ? (value as TemplateImagePayload[])
    : [];
}
