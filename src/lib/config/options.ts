import type {
  ArtifactKind,
  JobStage,
  OutputLanguage,
  PresentationStyle,
  SourceType,
} from "@/lib/schemas/domain";

export const sourceTypeOptions: Array<{
  value: SourceType;
  label: string;
  description: string;
}> = [
  {
    value: "student-book",
    label: "Student book",
    description: "Core textbook pages and reading passages.",
  },
  {
    value: "workbook",
    label: "Workbook",
    description: "Practice pages, drills, and independent tasks.",
  },
  {
    value: "teacher-book",
    label: "Teacher book",
    description: "Teacher guidance, answers, and pacing notes.",
  },
  {
    value: "other",
    label: "Other material",
    description: "Slides, handouts, or any extra lesson evidence.",
  },
];

export const outputLanguageOptions: Array<{
  value: OutputLanguage;
  label: string;
  description: string;
}> = [
  {
    value: "english",
    label: "English",
    description: "English output headings and teacher prompts.",
  },
  {
    value: "arabic",
    label: "Arabic",
    description: "Arabic output headings with Arabic guidance text.",
  },
  {
    value: "bilingual",
    label: "Bilingual",
    description: "English and Arabic labels together in the outputs.",
  },
];

export const presentationStyleOptions: Array<{
  value: PresentationStyle;
  label: string;
  description: string;
}> = [
  {
    value: "chalkboard",
    label: "Chalkboard",
    description: "Deep classroom tones with strong contrast.",
  },
  {
    value: "atlas",
    label: "Atlas",
    description: "Clean blue editorial slides for mixed-age classes.",
  },
  {
    value: "sunrise",
    label: "Sunrise",
    description: "Warm coral accenting for energetic lessons.",
  },
];

export const artifactLabels: Record<ArtifactKind, string> = {
  lessonPlan: "Lesson plan DOCX",
  presentation: "Presentation PPTX",
  worksheet: "Worksheet DOCX",
};

export const jobStageLabels: Record<JobStage, string> = {
  queued: "Queued",
  "saving-uploads": "Saving uploads",
  ocr: "Extracting text",
  parsing: "Structuring lesson data",
  "generating-lesson-plan": "Generating lesson plan",
  "generating-presentation": "Generating presentation",
  "generating-worksheet": "Generating worksheet",
  completed: "Completed",
  failed: "Failed",
};

export const sourceTypePriority: Record<SourceType, number> = {
  "teacher-book": 0,
  "student-book": 1,
  workbook: 2,
  other: 3,
};
