import { LessonForgeDashboard } from "@/components/lessonforge-dashboard";
import { listRecentJobs } from "@/lib/server/jobs/job-store";

export const dynamic = "force-dynamic";

export default async function Home() {
  const recentJobs = await listRecentJobs(6);

  return <LessonForgeDashboard initialJobs={recentJobs} />;
}
