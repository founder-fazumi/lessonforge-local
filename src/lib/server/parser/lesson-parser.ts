import { resolveSourceLabel } from "@/lib/config/localization";
import { sourceTypePriority } from "@/lib/config/options";
import type {
  ExtractedPage,
  GenerationMetadata,
  LessonEvidence,
  LessonSectionKey,
  StructuredLesson,
  UploadedAsset,
} from "@/lib/schemas/domain";
import {
  dedupeList,
  normalizeWhitespace,
  toLines,
  toParagraphs,
  truncate,
} from "@/lib/utils/text";

type PageBlock = {
  text: string;
  uploadId: string;
  sourceType: UploadedAsset["sourceType"];
  originalName: string;
  pageNumber: number;
  key: LessonSectionKey | null;
};

type LineRef = {
  text: string;
  uploadId: string;
  sourceType: UploadedAsset["sourceType"];
  originalName: string;
  pageNumber: number;
};

const sectionKeywordMap: Record<LessonSectionKey, string[]> = {
  topic: ["topic", "theme", "lesson title", "عنوان الدرس", "الموضوع"],
  objectives: [
    "objective",
    "objectives",
    "aim",
    "aims",
    "students will",
    "learning intention",
    "success criteria",
    "الأهداف",
    "هدف",
    "نواتج التعلم",
  ],
  vocabulary: [
    "vocabulary",
    "keywords",
    "new words",
    "key words",
    "المفردات",
    "الكلمات الجديدة",
  ],
  readingText: [
    "reading",
    "text",
    "passage",
    "story",
    "article",
    "النص",
    "القراءة",
  ],
  grammarFocus: [
    "grammar",
    "language focus",
    "structure",
    "tense",
    "phonics",
    "القواعد",
    "التراكيب",
  ],
  exercises: [
    "exercise",
    "exercises",
    "activity",
    "activities",
    "practice",
    "task",
    "حل",
    "نشاط",
    "تدريب",
  ],
  questions: [
    "question",
    "questions",
    "discuss",
    "ask",
    "think",
    "سؤال",
    "أسئلة",
  ],
  homework: [
    "homework",
    "for homework",
    "at home",
    "واجب",
    "الواجب",
  ],
  extension: [
    "extension",
    "challenge",
    "extra",
    "fast finishers",
    "more to do",
    "إثراء",
    "امتداد",
  ],
};

const grammarTerms = [
  "present simple",
  "past simple",
  "future",
  "question form",
  "verb",
  "noun",
  "adjective",
  "adverb",
  "preposition",
  "phonics",
  "grammar",
  "structure",
  "article",
  "clause",
  "فاعل",
  "فعل",
  "صفة",
  "ضمير",
  "حرف جر",
  "القواعد",
];

function stripLeadingMarkers(value: string): string {
  return value.replace(/^[-*0-9.)\s]+/, "").trim();
}

function detectSectionKey(value: string): LessonSectionKey | null {
  const normalized = value.toLowerCase();

  for (const [key, keywords] of Object.entries(sectionKeywordMap) as Array<
    [LessonSectionKey, string[]]
  >) {
    if (keywords.some((keyword) => normalized.includes(keyword))) {
      return key;
    }
  }

  return null;
}

function toEvidence(items: Array<PageBlock | LineRef>, maxItems = 4): LessonEvidence[] {
  return dedupeList(
    items.map((item) => `${item.uploadId}|${item.pageNumber}|${item.text}`),
    maxItems,
  ).map((compound) => {
    const [uploadId, pageNumber, ...textParts] = compound.split("|");
    const text = textParts.join("|");
    const matchingItem = items.find(
      (item) =>
        item.uploadId === uploadId &&
        item.pageNumber === Number(pageNumber) &&
        item.text === text,
    );

    if (!matchingItem) {
      throw new Error("Evidence mapping failed.");
    }

    return {
      uploadId: matchingItem.uploadId,
      sourceType: matchingItem.sourceType,
      pageNumber: matchingItem.pageNumber,
      excerpt: truncate(matchingItem.text, 220),
      originalName: matchingItem.originalName,
    };
  });
}

function buildBlocks(pages: ExtractedPage[]): PageBlock[] {
  return pages.flatMap((page) =>
    toParagraphs(page.cleanedText)
      .map((paragraph) => {
        const firstLine = paragraph.split("\n")[0] ?? paragraph;

        return {
          text: normalizeWhitespace(paragraph),
          uploadId: page.uploadId,
          sourceType: page.sourceType,
          originalName: page.originalName,
          pageNumber: page.pageNumber,
          key: detectSectionKey(firstLine),
        };
      })
      .filter((block) => Boolean(block.text)),
  );
}

function buildLines(pages: ExtractedPage[]): LineRef[] {
  return pages.flatMap((page) =>
    toLines(page.cleanedText)
      .map((line) => stripLeadingMarkers(line))
      .filter((line) => line.length > 2)
      .map((text) => ({
        text,
        uploadId: page.uploadId,
        sourceType: page.sourceType,
        originalName: page.originalName,
        pageNumber: page.pageNumber,
      })),
  );
}

function pickTopImages(uploads: UploadedAsset[]): string[] {
  return [...uploads]
    .sort(
      (left, right) =>
        sourceTypePriority[left.sourceType] - sourceTypePriority[right.sourceType],
    )
    .slice(0, 4)
    .map((upload) => upload.id);
}

function extractSectionList(blocks: PageBlock[], key: LessonSectionKey): string[] {
  return dedupeList(
    blocks
      .filter((block) => block.key === key)
      .flatMap((block) => toLines(block.text))
      .map(stripLeadingMarkers)
      .filter((line) => line.length > 3 && !detectSectionKey(line)),
  );
}

function extractVocabulary(blocks: PageBlock[], lines: LineRef[]): string[] {
  const seeded = extractSectionList(blocks, "vocabulary");
  const splitVocabulary = seeded.flatMap((item) =>
    item
      .split(/,|:|;|\/|\\/)
      .map((part) => part.trim())
      .filter((part) => part.length > 2 && part.length < 60),
  );

  const shortLines = lines
    .map((line) => line.text)
    .filter((line) => line.length < 40 && /[A-Za-z\u0600-\u06FF]/.test(line));

  return dedupeList([...splitVocabulary, ...shortLines], 8);
}

function extractReadingText(blocks: PageBlock[]): string {
  const readingBlocks = blocks.filter((block) => block.key === "readingText");
  const candidateBlocks = readingBlocks.length > 0 ? readingBlocks : blocks;

  return (
    [...candidateBlocks]
      .sort((left, right) => right.text.length - left.text.length)
      .map((block) => block.text)
      .find((text) => text.length > 120) ?? ""
  );
}

function extractGrammarFocus(blocks: PageBlock[], lines: LineRef[]): string[] {
  const blockItems = extractSectionList(blocks, "grammarFocus");
  const lineItems = lines
    .map((line) => line.text)
    .filter((line) =>
      grammarTerms.some((term) => line.toLowerCase().includes(term)),
    );

  return dedupeList([...blockItems, ...lineItems], 6);
}

function extractExercises(blocks: PageBlock[], lines: LineRef[]): string[] {
  const sectionItems = extractSectionList(blocks, "exercises");
  const imperativeLines = lines
    .map((line) => line.text)
    .filter((line) =>
      /^(complete|match|write|talk|discuss|circle|choose|fill|answer|read|listen|sort|solve|حل|اكتب|أكمل|اختر|اقرأ|استمع)/i.test(
        line,
      ),
    );

  return dedupeList([...sectionItems, ...imperativeLines], 8);
}

function extractQuestions(blocks: PageBlock[], lines: LineRef[]): string[] {
  const sectionItems = extractSectionList(blocks, "questions");
  const questionLines = lines
    .map((line) => line.text)
    .filter((line) => /[?؟]/.test(line));

  return dedupeList([...sectionItems, ...questionLines], 8);
}

function extractHomework(blocks: PageBlock[], exercises: string[]): string[] {
  const sectionItems = extractSectionList(blocks, "homework");
  if (sectionItems.length > 0) {
    return sectionItems.slice(0, 3);
  }

  if (exercises.length > 0) {
    return [`Finish: ${exercises[0]}`];
  }

  return ["Review the key vocabulary and be ready to explain the lesson idea."];
}

function extractExtension(blocks: PageBlock[], topic: string): string[] {
  const sectionItems = extractSectionList(blocks, "extension");
  if (sectionItems.length > 0) {
    return sectionItems.slice(0, 3);
  }

  return [`Ask learners to create one extra example connected to ${topic}.`];
}

function buildMaterials(
  metadata: GenerationMetadata,
  uploads: UploadedAsset[],
): string[] {
  const sourceMaterials = dedupeList(
    uploads.map((upload) => resolveSourceLabel("english", upload.sourceType)),
  );

  const materials = [
    ...sourceMaterials,
    "Projector or display screen",
    "Teacher lesson plan printout",
  ];

  if (metadata.includeWorksheet) {
    materials.push("Printed worksheet copies");
  }

  return dedupeList(materials);
}

export function parseLessonContent(
  metadata: GenerationMetadata,
  uploads: UploadedAsset[],
  extractedPages: ExtractedPage[],
): StructuredLesson {
  const blocks = buildBlocks(extractedPages);
  const lines = buildLines(extractedPages);

  const title = metadata.lessonTitle;
  const topic =
    metadata.lessonTitle ||
    blocks.find((block) => block.key === "topic")?.text ||
    blocks[0]?.text ||
    `${metadata.subject} lesson`;
  const objectives = dedupeList(
    [
      ...metadata.learningObjectives,
      ...extractSectionList(blocks, "objectives"),
    ],
    6,
  );
  const vocabulary = extractVocabulary(blocks, lines);
  const readingText = extractReadingText(blocks);
  const grammarFocus = extractGrammarFocus(blocks, lines);
  const exercises = extractExercises(blocks, lines);
  const questions = extractQuestions(blocks, lines);
  const homework = extractHomework(blocks, exercises);
  const extension = extractExtension(blocks, topic);
  const materials = buildMaterials(metadata, uploads);

  const summary = [
    `This lesson focuses on ${topic}.`,
    objectives[0] ? `The main teaching target is ${objectives[0]}.` : "",
    vocabulary[0]
      ? `Key vocabulary includes ${vocabulary.slice(0, 4).join(", ")}.`
      : "",
  ]
    .filter(Boolean)
    .join(" ");

  const warmUp = vocabulary.length
    ? `Project a lesson snapshot and ask learners to predict the meaning of ${vocabulary
        .slice(0, 3)
        .join(", ")} before revealing the page details.`
    : `Open with a short retrieval question that connects prior learning to ${topic}.`;

  const instructionSummary = readingText
    ? `Model the target learning with the source text, then highlight ${grammarFocus[0] ?? "the key language pattern"} through guided noticing.`
    : "Model the lesson content using the uploaded source pages and explicit teacher think-alouds.";

  const guidedPractice = dedupeList(
    [...exercises, ...questions.map((question) => `Discuss: ${question}`)],
    4,
  );

  const independentPractice = dedupeList(
    [
      ...exercises
        .filter((exercise) => /write|complete|answer|fill|sort|match/i.test(exercise))
        .slice(0, 3),
      metadata.includeWorksheet
        ? "Complete the generated worksheet independently."
        : "",
    ].filter(Boolean),
    4,
  );

  const assessment = dedupeList(
    [
      ...questions.slice(0, 3),
      `Check whether learners can explain ${topic} using the target vocabulary.`,
    ],
    4,
  );

  const differentiation = dedupeList(
    [
      vocabulary.length
        ? `Pre-teach ${vocabulary.slice(0, 4).join(", ")} with visuals for learners who need language support.`
        : "Provide sentence stems during whole-class practice.",
      grammarFocus[0]
        ? `Offer a scaffolded model before learners attempt ${grammarFocus[0]} independently.`
        : "Use a teacher model and one worked example before releasing the task.",
      extension[0] ? `Challenge fast finishers with: ${extension[0]}` : "",
    ].filter(Boolean),
    4,
  );

  const sourceTrace = extractedPages.map((page) => ({
    text: `${resolveSourceLabel("english", page.sourceType)} page ${page.pageNumber}: ${page.highlights
      .slice(0, 2)
      .join(" | ")}`,
    uploadId: page.uploadId,
    sourceType: page.sourceType,
    originalName: page.originalName,
    pageNumber: page.pageNumber,
  }));

  const teacherNotes = dedupeList(
    [
      `Highest-priority source: ${
        [...uploads]
          .sort(
            (left, right) =>
              sourceTypePriority[left.sourceType] -
              sourceTypePriority[right.sourceType],
          )
          .map((upload) => upload.originalName)[0] ?? "uploaded lesson page"
      }.`,
      readingText
        ? "Use the reading excerpt as the central modelling source before practice."
        : "Lean on the uploaded page visuals when introducing the task.",
      `Source trace: ${sourceTrace.slice(0, 2).map((item) => item.text).join(" || ")}`,
    ],
    4,
  );

  const wrapUpPrompts = dedupeList(
    [
      ...questions.slice(0, 2),
      `Exit ticket: write one sentence about ${topic}.`,
      homework[0],
    ],
    4,
  );

  const sectionEvidence: Record<string, LessonEvidence[]> = {
    topic: toEvidence(
      blocks.filter((block) => block.key === "topic").slice(0, 3),
      3,
    ),
    objectives: toEvidence(
      blocks.filter((block) => block.key === "objectives").slice(0, 4),
      4,
    ),
    vocabulary: toEvidence(
      blocks.filter((block) => block.key === "vocabulary").slice(0, 4),
      4,
    ),
    readingText: toEvidence(
      blocks.filter((block) => block.key === "readingText").slice(0, 3),
      3,
    ),
    grammarFocus: toEvidence(
      blocks.filter((block) => block.key === "grammarFocus").slice(0, 4),
      4,
    ),
    exercises: toEvidence(
      blocks.filter((block) => block.key === "exercises").slice(0, 4),
      4,
    ),
    questions: toEvidence(
      lines.filter((line) => /[?؟]/.test(line.text)).slice(0, 4),
      4,
    ),
    homework: toEvidence(
      blocks.filter((block) => block.key === "homework").slice(0, 2),
      2,
    ),
    extension: toEvidence(
      blocks.filter((block) => block.key === "extension").slice(0, 2),
      2,
    ),
  };

  const teachingSteps = dedupeList(
    [
      warmUp,
      instructionSummary,
      guidedPractice[0]
        ? `Guide learners through ${guidedPractice[0].replace(/^Discuss:\s*/, "")}.`
        : "",
      independentPractice[0]
        ? `Release learners to independent work: ${independentPractice[0]}`
        : "",
    ].filter(Boolean),
    5,
  );

  return {
    title,
    topic,
    summary,
    objectives:
      objectives.length > 0
        ? objectives
        : ["Understand the key idea from the uploaded lesson pages."],
    materials,
    vocabulary,
    readingText,
    grammarFocus,
    exercises,
    questions,
    homework,
    extension,
    warmUp,
    instructionSummary,
    teachingSteps,
    guidedPractice:
      guidedPractice.length > 0
        ? guidedPractice
        : ["Complete one guided practice task based on the uploaded page."],
    independentPractice:
      independentPractice.length > 0
        ? independentPractice
        : ["Complete an individual task from the lesson material."],
    assessment:
      assessment.length > 0
        ? assessment
        : ["Use a quick exit ticket to check the lesson objective."],
    differentiation,
    teacherNotes,
    wrapUpPrompts,
    sectionEvidence,
    selectedImageIds: pickTopImages(uploads),
  };
}
