import type { OutputLanguage, SourceType } from "@/lib/schemas/domain";

export type LabelKey =
  | "lessonPlanTitle"
  | "worksheetTitle"
  | "lessonInformation"
  | "subject"
  | "gradeOrYear"
  | "unit"
  | "duration"
  | "language"
  | "objectives"
  | "materials"
  | "warmUp"
  | "teachingSteps"
  | "guidedPractice"
  | "independentPractice"
  | "assessment"
  | "differentiation"
  | "homework"
  | "teacherNotes"
  | "vocabulary"
  | "instruction"
  | "practice"
  | "wrapUp"
  | "summary"
  | "readingText"
  | "grammarFocus"
  | "questions"
  | "extension"
  | "lessonSnapshots"
  | "sourceTrace";

const englishLabels: Record<LabelKey, string> = {
  lessonPlanTitle: "Lesson Plan",
  worksheetTitle: "Worksheet",
  lessonInformation: "Lesson Information",
  subject: "Subject",
  gradeOrYear: "Grade / Year",
  unit: "Unit",
  duration: "Duration",
  language: "Language",
  objectives: "Objectives",
  materials: "Materials",
  warmUp: "Warm-up / Starter",
  teachingSteps: "Teaching Steps",
  guidedPractice: "Guided Practice",
  independentPractice: "Independent Practice",
  assessment: "Assessment",
  differentiation: "Differentiation",
  homework: "Homework",
  teacherNotes: "Teacher Notes",
  vocabulary: "Key Vocabulary",
  instruction: "Instruction / Modelling",
  practice: "Activity / Practice",
  wrapUp: "Wrap-up / Exit Ticket",
  summary: "Lesson Snapshot",
  readingText: "Reading Text",
  grammarFocus: "Grammar Focus",
  questions: "Questions",
  extension: "Extension",
  lessonSnapshots: "Lesson Snapshots",
  sourceTrace: "Source Trace",
};

const arabicLabels: Record<LabelKey, string> = {
  lessonPlanTitle: "خطة الدرس",
  worksheetTitle: "ورقة العمل",
  lessonInformation: "معلومات الدرس",
  subject: "المادة",
  gradeOrYear: "الصف / المرحلة",
  unit: "الوحدة",
  duration: "المدة",
  language: "اللغة",
  objectives: "الأهداف",
  materials: "المواد",
  warmUp: "التهيئة",
  teachingSteps: "خطوات التدريس",
  guidedPractice: "تدريب موجّه",
  independentPractice: "تدريب مستقل",
  assessment: "التقويم",
  differentiation: "التمايز",
  homework: "الواجب المنزلي",
  teacherNotes: "ملاحظات المعلم",
  vocabulary: "المفردات الأساسية",
  instruction: "الشرح والنمذجة",
  practice: "النشاط والممارسة",
  wrapUp: "الختام / بطاقة الخروج",
  summary: "ملخص الدرس",
  readingText: "النص القرائي",
  grammarFocus: "التركيز اللغوي",
  questions: "الأسئلة",
  extension: "التوسع",
  lessonSnapshots: "لقطات من صفحات الدرس",
  sourceTrace: "تتبع المصدر",
};

const sourceLabels: Record<
  SourceType,
  { english: string; arabic: string }
> = {
  "student-book": {
    english: "Student book",
    arabic: "كتاب الطالب",
  },
  workbook: {
    english: "Workbook",
    arabic: "كتاب النشاط",
  },
  "teacher-book": {
    english: "Teacher book",
    arabic: "دليل المعلم",
  },
  other: {
    english: "Other material",
    arabic: "مادة أخرى",
  },
};

export function resolveLabel(
  language: OutputLanguage,
  key: LabelKey,
): string {
  if (language === "bilingual") {
    return `${englishLabels[key]} / ${arabicLabels[key]}`;
  }

  return language === "arabic" ? arabicLabels[key] : englishLabels[key];
}

export function resolveSourceLabel(
  language: OutputLanguage,
  sourceType: SourceType,
): string {
  if (language === "bilingual") {
    return `${sourceLabels[sourceType].english} / ${sourceLabels[sourceType].arabic}`;
  }

  return language === "arabic"
    ? sourceLabels[sourceType].arabic
    : sourceLabels[sourceType].english;
}
