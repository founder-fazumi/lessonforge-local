import { describe, expect, it } from "vitest";
import { parseLessonContent } from "@/lib/server/parser/lesson-parser";
import type {
  ExtractedPage,
  GenerationMetadata,
  UploadedAsset,
} from "@/lib/schemas/domain";

describe("parseLessonContent", () => {
  it("extracts key lesson sections from OCR text", () => {
    const metadata: GenerationMetadata = {
      subject: "English",
      gradeOrYear: "Grade 4",
      unit: "Weather",
      lessonTitle: "Weather and Seasons",
      durationMinutes: 45,
      learningObjectives: ["Describe the weather with target vocabulary."],
      outputLanguage: "english",
      includeWorksheet: true,
      presentationStyle: "chalkboard",
    };

    const uploads: UploadedAsset[] = [
      {
        id: "upload-1",
        sourceType: "student-book",
        originalName: "page-1.png",
        storedName: "page-1.png",
        mimeType: "image/png",
        relativePath: "data/jobs/demo/uploads/page-1.png",
        sizeBytes: 1200,
      },
    ];

    const extractedPages: ExtractedPage[] = [
      {
        id: "page-1",
        uploadId: "upload-1",
        sourceType: "student-book",
        originalName: "page-1.png",
        relativePath: "data/jobs/demo/uploads/page-1.png",
        pageNumber: 1,
        rawText: "",
        cleanedText: `Lesson Title: Weather and Seasons

Objectives
Students will describe the weather with target vocabulary.
Students will compare hot and cold seasons.

Vocabulary
sunny, windy, rainy, cloudy

Reading Text
Sara looks at the sky and says it is windy today. The children choose the right clothes for the season.

Grammar Focus
Use is and it is to describe weather.

Exercises
Match the weather words to the pictures.
Write two sentences about today's weather.

Questions
What should Sara wear on a rainy day?

Homework
Draw your favorite season and write one sentence about it.`,
        confidence: 92,
        highlights: ["Objectives", "Vocabulary", "Grammar Focus"],
      },
    ];

    const lesson = parseLessonContent(metadata, uploads, extractedPages);

    expect(lesson.objectives[0]).toContain("Describe");
    expect(lesson.vocabulary.join(" ")).toContain("sunny");
    expect(lesson.grammarFocus.join(" ")).toContain("weather");
    expect(lesson.homework[0]).toContain("Draw");
    expect(lesson.selectedImageIds).toContain("upload-1");
  });
});
