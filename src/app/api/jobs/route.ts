import { NextResponse } from "next/server";
import { createJobFromFormData } from "@/lib/server/jobs/create-job-request";
import { listRecentJobs } from "@/lib/server/jobs/job-store";

export const runtime = "nodejs";

export async function GET() {
  const jobs = await listRecentJobs(10);
  return NextResponse.json({ jobs });
}

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const job = await createJobFromFormData(formData);

    return NextResponse.json(
      {
        jobId: job.id,
      },
      { status: 202 },
    );
  } catch (error) {
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Unable to create job.",
      },
      { status: 400 },
    );
  }
}
