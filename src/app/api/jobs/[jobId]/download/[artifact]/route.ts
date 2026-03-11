import { promises as fs } from "node:fs";
import { NextResponse } from "next/server";
import { artifactKindSchema } from "@/lib/schemas/domain";
import { getJobRecord } from "@/lib/server/jobs/job-store";
import { resolveRepoPath } from "@/lib/server/storage/fs";

const contentTypes = {
  lessonPlan:
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  worksheet:
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  presentation:
    "application/vnd.openxmlformats-officedocument.presentationml.presentation",
} as const;

export const runtime = "nodejs";

export async function GET(
  _request: Request,
  context: { params: Promise<{ jobId: string; artifact: string }> },
) {
  const { jobId, artifact } = await context.params;
  const artifactKind = artifactKindSchema.parse(artifact);
  const job = await getJobRecord(jobId);

  if (!job) {
    return NextResponse.json({ error: "Job not found." }, { status: 404 });
  }

  const file = job.artifacts[artifactKind];

  if (!file) {
    return NextResponse.json(
      { error: "Artifact has not been generated for this job." },
      { status: 404 },
    );
  }

  const buffer = await fs.readFile(resolveRepoPath(file.relativePath));

  return new NextResponse(buffer, {
    headers: {
      "Content-Type": contentTypes[artifactKind],
      "Content-Disposition": `attachment; filename="${file.fileName}"`,
    },
  });
}
