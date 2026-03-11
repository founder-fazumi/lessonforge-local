import { promises as fs } from "node:fs";
import {
  generationMetadataSchema,
  jobRecordSchema,
  type GenerationMetadata,
  type JobRecord,
} from "@/lib/schemas/domain";
import {
  ensureDir,
  getJobDir,
  getJobFilePath,
  getJobOutputsDir,
  getJobUploadsDir,
  jobsDir,
  pathExists,
  readJsonFile,
  writeJsonFile,
} from "@/lib/server/storage/fs";

export type JobSummary = Pick<
  JobRecord,
  | "id"
  | "status"
  | "stage"
  | "progress"
  | "message"
  | "createdAt"
  | "updatedAt"
  | "completedAt"
  | "error"
> & {
  metadata: GenerationMetadata;
  uploadCount: number;
  artifactCount: number;
};

function toSummary(job: JobRecord): JobSummary {
  const artifactCount = Object.values(job.artifacts).filter(Boolean).length;

  return {
    id: job.id,
    status: job.status,
    stage: job.stage,
    progress: job.progress,
    message: job.message,
    createdAt: job.createdAt,
    updatedAt: job.updatedAt,
    completedAt: job.completedAt,
    error: job.error,
    metadata: generationMetadataSchema.parse(job.metadata),
    uploadCount: job.uploads.length,
    artifactCount,
  };
}

export async function createJobRecord(
  metadata: GenerationMetadata,
): Promise<JobRecord> {
  const now = new Date().toISOString();
  const id = crypto.randomUUID();

  await ensureDir(getJobDir(id));
  await ensureDir(getJobUploadsDir(id));
  await ensureDir(getJobOutputsDir(id));

  const job: JobRecord = {
    id,
    status: "queued",
    stage: "queued",
    progress: 0,
    message: "Waiting to start",
    createdAt: now,
    updatedAt: now,
    metadata,
    uploads: [],
    extractedPages: [],
    lesson: null,
    artifacts: {
      lessonPlan: null,
      presentation: null,
      worksheet: null,
    },
  };

  await writeJsonFile(getJobFilePath(id), job);
  return jobRecordSchema.parse(job);
}

export async function getJobRecord(jobId: string): Promise<JobRecord | null> {
  const jobFilePath = getJobFilePath(jobId);
  if (!(await pathExists(jobFilePath))) {
    return null;
  }

  const parsed = await readJsonFile<JobRecord>(jobFilePath);
  return jobRecordSchema.parse(parsed);
}

export async function updateJobRecord(
  jobId: string,
  updater: (job: JobRecord) => JobRecord,
): Promise<JobRecord> {
  const current = await getJobRecord(jobId);

  if (!current) {
    throw new Error(`Job ${jobId} not found.`);
  }

  const updated = jobRecordSchema.parse({
    ...updater(current),
    updatedAt: new Date().toISOString(),
  });

  await writeJsonFile(getJobFilePath(jobId), updated);
  return updated;
}

export async function listRecentJobs(limit = 6): Promise<JobSummary[]> {
  if (!(await pathExists(jobsDir))) {
    return [];
  }

  const entries = await fs.readdir(jobsDir, { withFileTypes: true });
  const jobs = await Promise.all(
    entries
      .filter((entry) => entry.isDirectory())
      .map((entry) => getJobRecord(entry.name)),
  );

  return jobs
    .filter((job): job is JobRecord => Boolean(job))
    .sort((left, right) => right.createdAt.localeCompare(left.createdAt))
    .slice(0, limit)
    .map(toSummary);
}
