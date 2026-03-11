import { generationMetadataSchema, sourceTypeSchema } from "@/lib/schemas/domain";
import { createJobRecord, updateJobRecord } from "@/lib/server/jobs/job-store";
import { processJob } from "@/lib/server/jobs/process-job";
import { saveJobUploads } from "@/lib/server/uploads/save-job-uploads";
import { splitObjectiveText } from "@/lib/utils/text";

function readRequiredText(formData: FormData, key: string): string {
  const value = formData.get(key);
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new Error(`Missing required field: ${key}.`);
  }

  return value.trim();
}

export async function createJobFromFormData(formData: FormData) {
  const files = formData
    .getAll("files")
    .filter((entry): entry is File => entry instanceof File);
  const sourceTypes = formData
    .getAll("sourceTypes")
    .map((entry) => sourceTypeSchema.parse(String(entry)));

  if (files.length === 0) {
    throw new Error("Upload at least one lesson image.");
  }

  if (files.length !== sourceTypes.length) {
    throw new Error("Each uploaded file must have a matching source label.");
  }

  const metadata = generationMetadataSchema.parse({
    subject: readRequiredText(formData, "subject"),
    gradeOrYear: readRequiredText(formData, "gradeOrYear"),
    unit: readRequiredText(formData, "unit"),
    lessonTitle: readRequiredText(formData, "lessonTitle"),
    durationMinutes: Number(readRequiredText(formData, "durationMinutes")),
    learningObjectives: splitObjectiveText(
      readRequiredText(formData, "learningObjectives"),
    ),
    outputLanguage: readRequiredText(formData, "outputLanguage"),
    includeWorksheet:
      readRequiredText(formData, "includeWorksheet").toLowerCase() === "true",
    presentationStyle: readRequiredText(formData, "presentationStyle"),
  });

  const job = await createJobRecord(metadata);

  await updateJobRecord(job.id, (currentJob) => ({
    ...currentJob,
    stage: "saving-uploads",
    progress: 5,
    message: "Saving uploaded lesson pages",
  }));

  const uploads = await saveJobUploads(
    job.id,
    files.map((file, index) => ({
      file,
      sourceType: sourceTypes[index],
    })),
  );

  const updatedJob = await updateJobRecord(job.id, (currentJob) => ({
    ...currentJob,
    uploads,
    stage: "queued",
    progress: 8,
    message: "Uploads saved. Starting generation.",
  }));

  void processJob(job.id);

  return updatedJob;
}
