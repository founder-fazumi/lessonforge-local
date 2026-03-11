"use client";

import {
  startTransition,
  useEffect,
  useEffectEvent,
  useState,
} from "react";
import clsx from "clsx";
import {
  Camera,
  CheckCircle2,
  Clock3,
  FileText,
  LoaderCircle,
  NotebookPen,
  Presentation,
  Sparkles,
  TriangleAlert,
  Upload,
} from "lucide-react";
import {
  artifactLabels,
  jobStageLabels,
  outputLanguageOptions,
  presentationStyleOptions,
  sourceTypeOptions,
} from "@/lib/config/options";
import type {
  Artifact,
  GenerationMetadata,
  JobRecord,
  JobStage,
  JobStatus,
  OutputLanguage,
  PresentationStyle,
  SourceType,
} from "@/lib/schemas/domain";
import { formatBytes, formatDateTime } from "@/lib/utils/format";

type JobSummary = {
  id: string;
  status: JobStatus;
  stage: JobStage;
  progress: number;
  message?: string;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
  error?: string;
  metadata: GenerationMetadata;
  uploadCount: number;
  artifactCount: number;
};

type SelectedUpload = {
  id: string;
  file: File;
  previewUrl: string;
  sourceType: SourceType;
};

const defaultForm = {
  subject: "",
  gradeOrYear: "",
  unit: "",
  lessonTitle: "",
  durationMinutes: "45",
  learningObjectives: "",
  outputLanguage: "english" as OutputLanguage,
  includeWorksheet: true,
  presentationStyle: "chalkboard" as PresentationStyle,
};

function toSummary(job: JobRecord): JobSummary {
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
    metadata: job.metadata,
    uploadCount: job.uploads.length,
    artifactCount: Object.values(job.artifacts).filter(Boolean).length,
  };
}

function upsertJobSummary(
  previous: JobSummary[],
  nextItem: JobSummary,
): JobSummary[] {
  const remaining = previous.filter((item) => item.id !== nextItem.id);
  return [nextItem, ...remaining]
    .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt))
    .slice(0, 6);
}

function ArtifactButton({ artifact }: { artifact: Artifact }) {
  const icon =
    artifact.kind === "presentation" ? (
      <Presentation className="h-4 w-4" />
    ) : artifact.kind === "worksheet" ? (
      <NotebookPen className="h-4 w-4" />
    ) : (
      <FileText className="h-4 w-4" />
    );

  return (
    <a
      className="inline-flex items-center gap-2 rounded-full border border-[var(--panel-border)] bg-white px-4 py-2 text-sm font-semibold text-[var(--foreground)] transition hover:border-[var(--primary)] hover:text-[var(--primary)]"
      href={artifact.downloadPath}
    >
      {icon}
      {artifactLabels[artifact.kind]}
    </a>
  );
}

function ReviewCard({
  title,
  items,
}: {
  title: string;
  items: string[];
}) {
  return (
    <div className="rounded-3xl border border-[var(--panel-border)] bg-white/75 p-5">
      <h3 className="text-sm font-semibold uppercase tracking-[0.18em] text-[var(--muted)]">
        {title}
      </h3>
      <div className="mt-3 space-y-2 text-sm text-[var(--foreground)]">
        {items.length === 0 ? (
          <p>No structured items detected yet.</p>
        ) : (
          items.map((item) => (
            <p key={`${title}-${item}`} className="leading-6">
              {item}
            </p>
          ))
        )}
      </div>
    </div>
  );
}

export function LessonForgeDashboard({
  initialJobs,
}: {
  initialJobs: JobSummary[];
}) {
  const [formValues, setFormValues] = useState(defaultForm);
  const [selectedUploads, setSelectedUploads] = useState<SelectedUpload[]>([]);
  const [currentJob, setCurrentJob] = useState<JobRecord | null>(null);
  const [recentJobs, setRecentJobs] = useState<JobSummary[]>(initialJobs);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const currentJobId = currentJob?.id;
  const currentJobStatus = currentJob?.status;

  const totalSelectedBytes = selectedUploads.reduce(
    (sum, upload) => sum + upload.file.size,
    0,
  );

  useEffect(() => {
    return () => {
      for (const upload of selectedUploads) {
        URL.revokeObjectURL(upload.previewUrl);
      }
    };
  }, [selectedUploads]);

  async function loadJob(jobId: string) {
    const response = await fetch(`/api/jobs/${jobId}`, { cache: "no-store" });
    if (!response.ok) {
      return;
    }

    const payload = (await response.json()) as JobRecord;
    startTransition(() => {
      setCurrentJob(payload);
      setRecentJobs((previous) => upsertJobSummary(previous, toSummary(payload)));
    });
  }

  const pollJob = useEffectEvent(async (jobId: string) => {
    await loadJob(jobId);
  });

  useEffect(() => {
    if (
      !currentJobId ||
      currentJobStatus === "completed" ||
      currentJobStatus === "failed"
    ) {
      return;
    }

    const intervalId = window.setInterval(() => {
      void pollJob(currentJobId);
    }, 1500);

    void pollJob(currentJobId);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [currentJobId, currentJobStatus]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitError(null);

    if (selectedUploads.length === 0) {
      setSubmitError("Upload at least one lesson image before generating.");
      return;
    }

    setIsSubmitting(true);

    const formData = new FormData();
    formData.set("subject", formValues.subject);
    formData.set("gradeOrYear", formValues.gradeOrYear);
    formData.set("unit", formValues.unit);
    formData.set("lessonTitle", formValues.lessonTitle);
    formData.set("durationMinutes", formValues.durationMinutes);
    formData.set("learningObjectives", formValues.learningObjectives);
    formData.set("outputLanguage", formValues.outputLanguage);
    formData.set("includeWorksheet", String(formValues.includeWorksheet));
    formData.set("presentationStyle", formValues.presentationStyle);

    for (const upload of selectedUploads) {
      formData.append("files", upload.file);
      formData.append("sourceTypes", upload.sourceType);
    }

    try {
      const response = await fetch("/api/jobs", {
        method: "POST",
        body: formData,
      });
      const payload = (await response.json()) as { jobId?: string; error?: string };

      if (!response.ok || !payload.jobId) {
        throw new Error(payload.error ?? "Unable to create generation job.");
      }

      await loadJob(payload.jobId);
    } catch (error) {
      setSubmitError(
        error instanceof Error ? error.message : "Unable to start the job.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function openExistingJob(jobId: string) {
    await loadJob(jobId);
  }

  return (
    <div className="min-h-screen">
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <section className="grid gap-6 lg:grid-cols-[1.25fr_0.75fr]">
          <div className="panel ink-grid overflow-hidden rounded-[2rem] p-8">
            <div className="inline-flex items-center gap-2 rounded-full bg-[var(--accent-soft)] px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-[var(--primary-strong)]">
              <Sparkles className="h-4 w-4" />
              Local-first teacher prep studio
            </div>
            <h1 className="mt-6 max-w-3xl text-4xl font-semibold leading-tight text-[var(--foreground)] sm:text-5xl">
              Turn lesson-page photos into an editable plan, deck, and worksheet.
            </h1>
            <p className="mt-5 max-w-2xl text-lg leading-8 text-[var(--muted)]">
              Upload textbook, workbook, teacher-book, or supporting lesson images. LessonForge
              extracts the content locally, structures it into teaching sections, and produces
              teacher-ready DOCX and PPTX files with traceable source evidence.
            </p>
            <div className="mt-8 grid gap-4 sm:grid-cols-3">
              <div className="rounded-3xl border border-[var(--panel-border)] bg-white/70 p-4">
                <Upload className="h-5 w-5 text-[var(--primary)]" />
                <p className="mt-3 text-sm font-semibold text-[var(--foreground)]">
                  Multi-source upload intake
                </p>
                <p className="mt-1 text-sm leading-6 text-[var(--muted)]">
                  Label every image by source so downstream outputs stay grounded.
                </p>
              </div>
              <div className="rounded-3xl border border-[var(--panel-border)] bg-white/70 p-4">
                <Camera className="h-5 w-5 text-[var(--primary)]" />
                <p className="mt-3 text-sm font-semibold text-[var(--foreground)]">
                  OCR plus lesson parsing
                </p>
                <p className="mt-1 text-sm leading-6 text-[var(--muted)]">
                  Extracts text, identifies likely lesson sections, and merges evidence.
                </p>
              </div>
              <div className="rounded-3xl border border-[var(--panel-border)] bg-white/70 p-4">
                <Presentation className="h-5 w-5 text-[var(--primary)]" />
                <p className="mt-3 text-sm font-semibold text-[var(--foreground)]">
                  Editable outputs
                </p>
                <p className="mt-1 text-sm leading-6 text-[var(--muted)]">
                  Generates a DOCX lesson plan, PPTX deck, and optional worksheet.
                </p>
              </div>
            </div>
          </div>

          <aside className="panel panel-strong rounded-[2rem] p-6">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--muted)]">
              What happens in a run
            </p>
            <div className="mt-5 space-y-4">
              {[
                "Save and label lesson images on the local filesystem.",
                "Run OCR with bundled Tesseract language data.",
                "Parse objectives, vocabulary, reading, grammar, exercises, and homework.",
                "Generate structured DOCX and PPTX files from repo templates.",
              ].map((step, index) => (
                <div key={step} className="flex gap-3">
                  <div className="mt-1 flex h-7 w-7 items-center justify-center rounded-full bg-[var(--primary)] text-xs font-bold text-white">
                    {index + 1}
                  </div>
                  <p className="text-sm leading-6 text-[var(--foreground)]">{step}</p>
                </div>
              ))}
            </div>
            <div className="mt-8 rounded-3xl border border-[var(--panel-border)] bg-white/80 p-5">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--muted)]">
                Current local mode
              </p>
              <div className="mt-4 flex items-center gap-3">
                <CheckCircle2 className="h-5 w-5 text-[var(--success)]" />
                <p className="text-sm text-[var(--foreground)]">
                  Files persist under the repository data folder. No login required.
                </p>
              </div>
            </div>
          </aside>
        </section>

        <section className="mt-6 grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
          <form className="panel rounded-[2rem] p-6 sm:p-8" onSubmit={handleSubmit}>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--muted)]">
                  Lesson Intake
                </p>
                <h2 className="mt-2 text-2xl font-semibold text-[var(--foreground)]">
                  Upload lesson evidence and set the generation brief.
                </h2>
              </div>
              <div className="rounded-full border border-[var(--panel-border)] bg-white/80 px-4 py-2 text-sm text-[var(--muted)]">
                {selectedUploads.length} files · {formatBytes(totalSelectedBytes)}
              </div>
            </div>

            <div className="mt-6 rounded-[1.75rem] border border-dashed border-[var(--primary)]/35 bg-white/80 p-5">
              <label className="flex cursor-pointer flex-col items-center justify-center rounded-[1.4rem] border border-transparent px-4 py-8 text-center transition hover:border-[var(--primary)]/20 hover:bg-[var(--accent-soft)]">
                <Upload className="h-8 w-8 text-[var(--primary)]" />
                <span className="mt-3 text-lg font-semibold text-[var(--foreground)]">
                  Choose lesson images
                </span>
                <span className="mt-1 max-w-md text-sm leading-6 text-[var(--muted)]">
                  JPEG, PNG, WEBP, BMP, or GIF files. Photos of textbook pages are fine.
                </span>
                <input
                  accept="image/*"
                  className="sr-only"
                  multiple
                  type="file"
                  onChange={(event) => {
                    const files = Array.from(event.target.files ?? []);
                    setSelectedUploads((previous) => {
                      for (const upload of previous) {
                        URL.revokeObjectURL(upload.previewUrl);
                      }

                      return files.map((file) => ({
                        id: crypto.randomUUID(),
                        file,
                        previewUrl: URL.createObjectURL(file),
                        sourceType: "student-book",
                      }));
                    });
                  }}
                />
              </label>

              {selectedUploads.length > 0 && (
                <div className="mt-5 grid gap-3">
                  {selectedUploads.map((upload) => (
                    <div
                      key={upload.id}
                      className="grid gap-3 rounded-[1.4rem] border border-[var(--panel-border)] bg-white/90 p-3 sm:grid-cols-[96px_1fr_220px]"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        alt={upload.file.name}
                        className="h-24 w-full rounded-2xl object-cover"
                        src={upload.previewUrl}
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[var(--foreground)]">
                          {upload.file.name}
                        </p>
                        <p className="mt-1 text-sm text-[var(--muted)]">
                          {formatBytes(upload.file.size)}
                        </p>
                      </div>
                      <label className="space-y-2 text-sm text-[var(--muted)]">
                        <span>Source label</span>
                        <select
                          className="input-shell w-full rounded-2xl px-3 py-3 text-[var(--foreground)] outline-none"
                          value={upload.sourceType}
                          onChange={(event) => {
                            const nextValue = event.target.value as SourceType;
                            setSelectedUploads((previous) =>
                              previous.map((item) =>
                                item.id === upload.id
                                  ? { ...item, sourceType: nextValue }
                                  : item,
                              ),
                            );
                          }}
                        >
                          {sourceTypeOptions.map((option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-6 grid gap-4 md:grid-cols-2">
              {[
                ["subject", "Subject"],
                ["gradeOrYear", "Grade / Year"],
                ["unit", "Unit"],
                ["lessonTitle", "Lesson title"],
              ].map(([key, label]) => (
                <label key={key} className="space-y-2 text-sm text-[var(--muted)]">
                  <span>{label}</span>
                  <input
                    className="input-shell w-full rounded-2xl px-4 py-3 text-[var(--foreground)] outline-none"
                    value={formValues[key as keyof typeof defaultForm] as string}
                    onChange={(event) =>
                      setFormValues((previous) => ({
                        ...previous,
                        [key]: event.target.value,
                      }))
                    }
                  />
                </label>
              ))}
            </div>

            <div className="mt-4 grid gap-4 md:grid-cols-[180px_1fr]">
              <label className="space-y-2 text-sm text-[var(--muted)]">
                <span>Duration (minutes)</span>
                <input
                  className="input-shell w-full rounded-2xl px-4 py-3 text-[var(--foreground)] outline-none"
                  min={15}
                  step={5}
                  type="number"
                  value={formValues.durationMinutes}
                  onChange={(event) =>
                    setFormValues((previous) => ({
                      ...previous,
                      durationMinutes: event.target.value,
                    }))
                  }
                />
              </label>
              <label className="space-y-2 text-sm text-[var(--muted)]">
                <span>Learning objectives</span>
                <textarea
                  className="input-shell min-h-[132px] w-full rounded-2xl px-4 py-3 text-[var(--foreground)] outline-none"
                  placeholder="One objective per line"
                  value={formValues.learningObjectives}
                  onChange={(event) =>
                    setFormValues((previous) => ({
                      ...previous,
                      learningObjectives: event.target.value,
                    }))
                  }
                />
              </label>
            </div>

            <div className="mt-6 grid gap-4 lg:grid-cols-2">
              <div>
                <p className="text-sm text-[var(--muted)]">Output language</p>
                <div className="mt-3 grid gap-3">
                  {outputLanguageOptions.map((option) => (
                    <button
                      key={option.value}
                      className={clsx(
                        "rounded-[1.35rem] border px-4 py-4 text-left transition",
                        formValues.outputLanguage === option.value
                          ? "border-[var(--primary)] bg-[var(--accent-soft)]"
                          : "border-[var(--panel-border)] bg-white/70 hover:border-[var(--primary)]/30",
                      )}
                      type="button"
                      onClick={() =>
                        setFormValues((previous) => ({
                          ...previous,
                          outputLanguage: option.value,
                        }))
                      }
                    >
                      <p className="font-semibold text-[var(--foreground)]">{option.label}</p>
                      <p className="mt-1 text-sm leading-6 text-[var(--muted)]">
                        {option.description}
                      </p>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-sm text-[var(--muted)]">Presentation style</p>
                <div className="mt-3 grid gap-3">
                  {presentationStyleOptions.map((option) => (
                    <button
                      key={option.value}
                      className={clsx(
                        "rounded-[1.35rem] border px-4 py-4 text-left transition",
                        formValues.presentationStyle === option.value
                          ? "border-[var(--primary)] bg-[var(--accent-soft)]"
                          : "border-[var(--panel-border)] bg-white/70 hover:border-[var(--primary)]/30",
                      )}
                      type="button"
                      onClick={() =>
                        setFormValues((previous) => ({
                          ...previous,
                          presentationStyle: option.value,
                        }))
                      }
                    >
                      <p className="font-semibold text-[var(--foreground)]">{option.label}</p>
                      <p className="mt-1 text-sm leading-6 text-[var(--muted)]">
                        {option.description}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-[1.5rem] border border-[var(--panel-border)] bg-white/75 px-4 py-4">
              <div>
                <p className="text-sm font-semibold text-[var(--foreground)]">
                  Generate worksheet too
                </p>
                <p className="text-sm text-[var(--muted)]">
                  Adds a printable DOCX worksheet derived from the lesson content.
                </p>
              </div>
              <div className="inline-flex rounded-full border border-[var(--panel-border)] bg-[var(--surface)] p-1">
                {[
                  { label: "Yes", value: true },
                  { label: "No", value: false },
                ].map((option) => (
                  <button
                    key={String(option.value)}
                    className={clsx(
                      "rounded-full px-4 py-2 text-sm font-semibold transition",
                      formValues.includeWorksheet === option.value
                        ? "bg-[var(--primary)] text-white"
                        : "text-[var(--muted)]",
                    )}
                    type="button"
                    onClick={() =>
                      setFormValues((previous) => ({
                        ...previous,
                        includeWorksheet: option.value,
                      }))
                    }
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>

            {submitError && (
              <div className="mt-5 flex items-center gap-3 rounded-2xl border border-[var(--danger)]/20 bg-[var(--danger)]/8 px-4 py-3 text-sm text-[var(--danger)]">
                <TriangleAlert className="h-4 w-4" />
                {submitError}
              </div>
            )}

            <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
              <p className="text-sm text-[var(--muted)]">
                The app stores uploads and outputs locally under the repository data folder.
              </p>
              <button
                className="inline-flex items-center gap-2 rounded-full bg-[var(--primary)] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[var(--primary-strong)] disabled:cursor-not-allowed disabled:opacity-60"
                disabled={isSubmitting}
                type="submit"
              >
                {isSubmitting ? (
                  <LoaderCircle className="h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4" />
                )}
                Generate outputs
              </button>
            </div>
          </form>

          <div className="space-y-6">
            <section className="panel rounded-[2rem] p-6">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--muted)]">
                    Job progress
                  </p>
                  <h2 className="mt-2 text-2xl font-semibold text-[var(--foreground)]">
                    {currentJob ? currentJob.metadata.lessonTitle : "No active run"}
                  </h2>
                </div>
                {currentJob && (
                  <div
                    className={clsx(
                      "rounded-full px-4 py-2 text-sm font-semibold",
                      currentJob.status === "completed"
                        ? "bg-[var(--success)]/12 text-[var(--success)]"
                        : currentJob.status === "failed"
                          ? "bg-[var(--danger)]/12 text-[var(--danger)]"
                          : "bg-[var(--accent-soft)] text-[var(--primary)]",
                    )}
                  >
                    {jobStageLabels[currentJob.stage]}
                  </div>
                )}
              </div>

              {currentJob ? (
                <>
                  <div className="mt-5 overflow-hidden rounded-full bg-[var(--surface-strong)]">
                    <div
                      className="h-3 rounded-full bg-[linear-gradient(90deg,var(--primary),var(--accent))] transition-all"
                      style={{ width: `${currentJob.progress}%` }}
                    />
                  </div>
                  <div className="mt-4 flex items-start gap-3 text-sm text-[var(--muted)]">
                    {currentJob.status === "failed" ? (
                      <TriangleAlert className="mt-0.5 h-4 w-4 text-[var(--danger)]" />
                    ) : currentJob.status === "completed" ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 text-[var(--success)]" />
                    ) : (
                      <Clock3 className="mt-0.5 h-4 w-4 text-[var(--primary)]" />
                    )}
                    <div>
                      <p>{currentJob.message}</p>
                      <p className="mt-1">Updated {formatDateTime(currentJob.updatedAt)}</p>
                      {currentJob.error && (
                        <p className="mt-1 text-[var(--danger)]">{currentJob.error}</p>
                      )}
                    </div>
                  </div>

                  {(currentJob.artifacts.lessonPlan ||
                    currentJob.artifacts.presentation ||
                    currentJob.artifacts.worksheet) && (
                    <div className="mt-5 flex flex-wrap gap-3">
                      {Object.values(currentJob.artifacts)
                        .filter((artifact): artifact is Artifact => Boolean(artifact))
                        .map((artifact) => (
                          <ArtifactButton key={artifact.kind} artifact={artifact} />
                        ))}
                    </div>
                  )}
                </>
              ) : (
                <p className="mt-5 text-sm leading-6 text-[var(--muted)]">
                  Start a run to see upload progress, OCR status, and downloads here.
                </p>
              )}
            </section>

            <section className="panel rounded-[2rem] p-6">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--muted)]">
                  Output review
                </p>
                <h2 className="mt-2 text-2xl font-semibold text-[var(--foreground)]">
                  Structured lesson preview
                </h2>
              </div>

              {currentJob?.lesson ? (
                <div className="mt-5 grid gap-4">
                  <ReviewCard title="Objectives" items={currentJob.lesson.objectives} />
                  <ReviewCard
                    title="Vocabulary"
                    items={currentJob.lesson.vocabulary.slice(0, 6)}
                  />
                  <ReviewCard
                    title="Teaching steps"
                    items={currentJob.lesson.teachingSteps}
                  />
                  <ReviewCard
                    title="Assessment"
                    items={currentJob.lesson.assessment}
                  />
                  <ReviewCard
                    title="Source evidence"
                    items={currentJob.extractedPages.map(
                      (page) =>
                        `${page.originalName} (${page.sourceType}) - ${page.highlights
                          .slice(0, 2)
                          .join(" | ")}`,
                    )}
                  />
                </div>
              ) : (
                <p className="mt-4 text-sm leading-6 text-[var(--muted)]">
                  The parsed lesson structure will appear here once OCR and parsing finish.
                </p>
              )}
            </section>

            <section className="panel rounded-[2rem] p-6">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--muted)]">
                  Recent jobs
                </p>
                <h2 className="mt-2 text-2xl font-semibold text-[var(--foreground)]">
                  Local history
                </h2>
              </div>
              <div className="mt-5 space-y-3">
                {recentJobs.length === 0 ? (
                  <p className="text-sm text-[var(--muted)]">No jobs recorded yet.</p>
                ) : (
                  recentJobs.map((job) => (
                    <button
                      key={job.id}
                      className="w-full rounded-[1.35rem] border border-[var(--panel-border)] bg-white/75 p-4 text-left transition hover:border-[var(--primary)]/30"
                      type="button"
                      onClick={() => void openExistingJob(job.id)}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <p className="font-semibold text-[var(--foreground)]">
                            {job.metadata.lessonTitle}
                          </p>
                          <p className="mt-1 text-sm text-[var(--muted)]">
                            {job.metadata.subject} · {job.metadata.gradeOrYear} · {job.uploadCount} uploads
                          </p>
                        </div>
                        <div className="rounded-full border border-[var(--panel-border)] bg-[var(--surface)] px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--muted)]">
                          {job.status}
                        </div>
                      </div>
                      <p className="mt-3 text-sm text-[var(--muted)]">
                        {job.message ?? jobStageLabels[job.stage]} · {formatDateTime(job.updatedAt)}
                      </p>
                    </button>
                  ))
                )}
              </div>
            </section>
          </div>
        </section>
      </div>
    </div>
  );
}
