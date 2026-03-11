import { promises as fs } from "node:fs";
import path from "node:path";

const baseUrl = process.argv[2] ?? "http://127.0.0.1:3000";

async function main() {
  const samplePath = path.join(process.cwd(), "sample-inputs", "demo-lesson.png");
  const sampleBuffer = await fs.readFile(samplePath);

  const formData = new FormData();
  formData.set("subject", "English");
  formData.set("gradeOrYear", "Grade 4");
  formData.set("unit", "Weather");
  formData.set("lessonTitle", "Weather and Seasons");
  formData.set("durationMinutes", "45");
  formData.set(
    "learningObjectives",
    ["Describe the weather with target vocabulary.", "Compare seasonal choices."].join("\n"),
  );
  formData.set("outputLanguage", "english");
  formData.set("includeWorksheet", "true");
  formData.set("presentationStyle", "chalkboard");
  formData.append(
    "files",
    new File([sampleBuffer], "demo-lesson.png", { type: "image/png" }),
  );
  formData.append("sourceTypes", "student-book");

  console.log(`Posting smoke job to ${baseUrl}...`);
  const createResponse = await fetch(`${baseUrl}/api/jobs`, {
    method: "POST",
    body: formData,
  });

  if (!createResponse.ok) {
    throw new Error(`Create job failed: ${await createResponse.text()}`);
  }

  const { jobId } = (await createResponse.json()) as { jobId: string };
  console.log(`Created job ${jobId}`);

  for (let attempt = 0; attempt < 180; attempt += 1) {
    await new Promise((resolve) => setTimeout(resolve, 1000));
    const jobResponse = await fetch(`${baseUrl}/api/jobs/${jobId}`, {
      cache: "no-store",
    });

    if (!jobResponse.ok) {
      throw new Error(`Job status fetch failed: ${await jobResponse.text()}`);
    }

    const job = (await jobResponse.json()) as {
      status: string;
      stage: string;
      progress: number;
      error?: string;
      artifacts: Record<string, { downloadPath: string; fileName: string } | null>;
    };

    console.log(`Stage: ${job.stage} (${job.progress}%)`);

    if (job.status === "failed") {
      throw new Error(job.error ?? "Smoke job failed.");
    }

    if (job.status === "completed") {
      const downloads = Object.values(job.artifacts).filter(Boolean) as Array<{
        downloadPath: string;
        fileName: string;
      }>;

      for (const artifact of downloads) {
        const artifactResponse = await fetch(`${baseUrl}${artifact.downloadPath}`);
        if (!artifactResponse.ok) {
          throw new Error(`Artifact download failed for ${artifact.fileName}`);
        }
        console.log(`Verified ${artifact.fileName}`);
      }

      console.log("Smoke test completed successfully.");
      return;
    }
  }

  throw new Error("Smoke test timed out waiting for completion.");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
