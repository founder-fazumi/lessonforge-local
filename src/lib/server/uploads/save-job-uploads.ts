import { promises as fs } from "node:fs";
import path from "node:path";
import type { SourceType, UploadedAsset } from "@/lib/schemas/domain";
import { getJobUploadsDir, toRepoRelative } from "@/lib/server/storage/fs";
import { slugify } from "@/lib/utils/text";

const supportedMimeTypes = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/bmp",
  "image/gif",
]);

function getMaxUploadBytes(): number {
  const configuredMb = Number(process.env.LESSONFORGE_MAX_UPLOAD_MB ?? "20");
  return Math.max(5, configuredMb) * 1024 * 1024;
}

function getFileExtension(fileName: string, mimeType: string): string {
  const originalExtension = path.extname(fileName).toLowerCase();
  if (originalExtension) {
    return originalExtension;
  }

  switch (mimeType) {
    case "image/png":
      return ".png";
    case "image/webp":
      return ".webp";
    case "image/bmp":
      return ".bmp";
    case "image/gif":
      return ".gif";
    default:
      return ".jpg";
  }
}

export async function saveJobUploads(
  jobId: string,
  inputs: Array<{ file: File; sourceType: SourceType }>,
): Promise<UploadedAsset[]> {
  const uploadsDir = getJobUploadsDir(jobId);
  const maxUploadBytes = getMaxUploadBytes();
  const results: UploadedAsset[] = [];

  for (const [index, input] of inputs.entries()) {
    const { file, sourceType } = input;

    if (!supportedMimeTypes.has(file.type)) {
      throw new Error(
        `Unsupported file type for ${file.name}. Use JPEG, PNG, WEBP, BMP, or GIF.`,
      );
    }

    if (file.size > maxUploadBytes) {
      throw new Error(
        `${file.name} is larger than the ${Math.round(maxUploadBytes / 1024 / 1024)} MB upload limit.`,
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const extension = getFileExtension(file.name, file.type);
    const baseName = slugify(path.parse(file.name).name) || `page-${index + 1}`;
    const storedName = `${String(index + 1).padStart(2, "0")}-${baseName}${extension}`;
    const absolutePath = path.join(uploadsDir, storedName);

    await fs.writeFile(absolutePath, buffer);

    results.push({
      id: crypto.randomUUID(),
      sourceType,
      originalName: file.name,
      storedName,
      mimeType: file.type,
      relativePath: toRepoRelative(absolutePath),
      sizeBytes: file.size,
    });
  }

  return results;
}
