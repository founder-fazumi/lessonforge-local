import { generateLessonPlanDocx } from "@/lib/server/documents/generate-lesson-plan";
import { generatePresentationPptx } from "@/lib/server/documents/generate-presentation";
import { generateWorksheetDocx } from "@/lib/server/documents/generate-worksheet";
import { getJobRecord, updateJobRecord } from "@/lib/server/jobs/job-store";
import { extractTextFromUploads } from "@/lib/server/ocr/tesseract-ocr";
import { parseLessonContent } from "@/lib/server/parser/lesson-parser";
import type { JobStage, JobStatus } from "@/lib/schemas/domain";

async function setJobStage(
  jobId: string,
  patch: {
    progress: number;
    stage: JobStage;
    status?: JobStatus;
    message: string;
    error?: string;
    completedAt?: string;
  },
) {
  await updateJobRecord(jobId, (job) => ({
    ...job,
    status: patch.status ?? job.status,
    stage: patch.stage,
    progress: patch.progress,
    message: patch.message,
    error: patch.error,
    completedAt: patch.completedAt ?? job.completedAt,
  }));
}

export async function processJob(jobId: string): Promise<void> {
  try {
    await setJobStage(jobId, {
      status: "processing",
      stage: "ocr",
      progress: 12,
      message: "Preparing the OCR pipeline",
    });

    const initialJob = await getJobRecord(jobId);
    if (!initialJob) {
      throw new Error(`Job ${jobId} does not exist.`);
    }

    const extractedPages = await extractTextFromUploads(
      initialJob.uploads,
      initialJob.metadata.outputLanguage,
      async ({ current, total, upload }) => {
        await setJobStage(jobId, {
          status: "processing",
          stage: "ocr",
          progress: 12 + Math.round((current / total) * 43),
          message: `Extracting text from ${upload.originalName} (${current}/${total})`,
        });
      },
    );

    await updateJobRecord(jobId, (job) => ({
      ...job,
      extractedPages,
      stage: "parsing",
      status: "processing",
      progress: 62,
      message: "Structuring lesson content",
    }));

    const parsedJob = await getJobRecord(jobId);
    if (!parsedJob) {
      throw new Error(`Job ${jobId} disappeared during parsing.`);
    }

    const lesson = parseLessonContent(
      parsedJob.metadata,
      parsedJob.uploads,
      extractedPages,
    );

    await updateJobRecord(jobId, (job) => ({
      ...job,
      lesson,
      stage: "generating-lesson-plan",
      status: "processing",
      progress: 72,
      message: "Building the lesson plan document",
    }));

    const lessonPlan = await generateLessonPlanDocx({
      jobId,
      metadata: parsedJob.metadata,
      lesson,
      uploads: parsedJob.uploads,
    });

    await updateJobRecord(jobId, (job) => ({
      ...job,
      artifacts: {
        ...job.artifacts,
        lessonPlan,
      },
      stage: "generating-presentation",
      status: "processing",
      progress: 84,
      message: "Building the classroom presentation",
    }));

    const presentation = await generatePresentationPptx({
      jobId,
      metadata: parsedJob.metadata,
      lesson,
      uploads: parsedJob.uploads,
    });

    await updateJobRecord(jobId, (job) => ({
      ...job,
      artifacts: {
        ...job.artifacts,
        presentation,
      },
      stage: parsedJob.metadata.includeWorksheet
        ? "generating-worksheet"
        : "completed",
      status: parsedJob.metadata.includeWorksheet ? "processing" : "completed",
      progress: parsedJob.metadata.includeWorksheet ? 94 : 100,
      message: parsedJob.metadata.includeWorksheet
        ? "Building the printable worksheet"
        : "Generation complete",
      completedAt: parsedJob.metadata.includeWorksheet
        ? undefined
        : new Date().toISOString(),
    }));

    if (parsedJob.metadata.includeWorksheet) {
      const worksheet = await generateWorksheetDocx({
        jobId,
        metadata: parsedJob.metadata,
        lesson,
        uploads: parsedJob.uploads,
      });

      await updateJobRecord(jobId, (job) => ({
        ...job,
        artifacts: {
          ...job.artifacts,
          worksheet,
        },
        stage: "completed",
        status: "completed",
        progress: 100,
        message: "Generation complete",
        completedAt: new Date().toISOString(),
      }));
      return;
    }

    await setJobStage(jobId, {
      stage: "completed",
      status: "completed",
      progress: 100,
      message: "Generation complete",
      completedAt: new Date().toISOString(),
    });
  } catch (error) {
    await setJobStage(jobId, {
      stage: "failed",
      status: "failed",
      progress: 100,
      message: "Generation failed",
      error: error instanceof Error ? error.message : "Unknown error",
      completedAt: new Date().toISOString(),
    });
  }
}
