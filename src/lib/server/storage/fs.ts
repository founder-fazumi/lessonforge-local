import { promises as fs } from "node:fs";
import path from "node:path";

const repoRoot = process.cwd();

export const dataDir = process.env.LESSONFORGE_DATA_DIR
  ? path.resolve(process.env.LESSONFORGE_DATA_DIR)
  : path.join(repoRoot, "data");

export const jobsDir = path.join(dataDir, "jobs");
export const templatesDir = path.join(repoRoot, "templates");

export async function ensureDir(dirPath: string): Promise<void> {
  await fs.mkdir(dirPath, { recursive: true });
}

export async function pathExists(targetPath: string): Promise<boolean> {
  try {
    await fs.access(targetPath);
    return true;
  } catch {
    return false;
  }
}

export async function readJsonFile<T>(filePath: string): Promise<T> {
  const raw = await fs.readFile(filePath, "utf8");
  return JSON.parse(raw) as T;
}

export async function writeJsonFile(
  filePath: string,
  data: unknown,
): Promise<void> {
  await ensureDir(path.dirname(filePath));
  await fs.writeFile(filePath, `${JSON.stringify(data, null, 2)}\n`, "utf8");
}

export async function getFileSize(filePath: string): Promise<number> {
  const stats = await fs.stat(filePath);
  return stats.size;
}

export function resolveRepoPath(relativePath: string): string {
  return path.isAbsolute(relativePath)
    ? relativePath
    : path.join(repoRoot, relativePath);
}

export function toRepoRelative(absolutePath: string): string {
  return path.relative(repoRoot, absolutePath).replace(/\\/g, "/");
}

export function getJobDir(jobId: string): string {
  return path.join(jobsDir, jobId);
}

export function getJobFilePath(jobId: string): string {
  return path.join(getJobDir(jobId), "job.json");
}

export function getJobUploadsDir(jobId: string): string {
  return path.join(getJobDir(jobId), "uploads");
}

export function getJobOutputsDir(jobId: string): string {
  return path.join(getJobDir(jobId), "outputs");
}
