import { promises as fs } from "node:fs";
import path from "node:path";
import araData from "@tesseract.js-data/ara";
import engData from "@tesseract.js-data/eng";
import { createWorker } from "tesseract.js";
import type {
  ExtractedPage,
  OutputLanguage,
  UploadedAsset,
} from "@/lib/schemas/domain";
import {
  dataDir,
  ensureDir,
  resolveRepoPath,
} from "@/lib/server/storage/fs";
import { dedupeList, toLines } from "@/lib/utils/text";

type TesseractPackage = {
  langPath: string;
};

const tesseractPackages: Record<"eng" | "ara", TesseractPackage> = {
  eng: engData as TesseractPackage,
  ara: araData as TesseractPackage,
};

const tessdataDir = path.join(dataDir, "tessdata");
const tesscacheDir = path.join(dataDir, "tesscache");

function getLangCodes(language: OutputLanguage): Array<"eng" | "ara"> {
  if (language === "arabic") {
    return ["ara"];
  }

  if (language === "bilingual") {
    return ["eng", "ara"];
  }

  return ["eng"];
}

async function ensureLocalTessdata(codes: Array<"eng" | "ara">): Promise<void> {
  await ensureDir(tessdataDir);
  await ensureDir(tesscacheDir);

  for (const code of codes) {
    const sourceFile = path.join(tesseractPackages[code].langPath, `${code}.traineddata.gz`);
    const targetFile = path.join(tessdataDir, `${code}.traineddata.gz`);

    try {
      await fs.access(targetFile);
    } catch {
      await fs.copyFile(sourceFile, targetFile);
    }
  }
}

function cleanExtractedText(rawText: string): string {
  return rawText
    .replace(/\r/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line && !/^(page\s*)?\d+$/i.test(line))
    .join("\n")
    .trim();
}

export async function extractTextFromUploads(
  uploads: UploadedAsset[],
  outputLanguage: OutputLanguage,
  onPageStart?: (payload: {
    current: number;
    total: number;
    upload: UploadedAsset;
  }) => Promise<void> | void,
): Promise<ExtractedPage[]> {
  const langCodes = getLangCodes(outputLanguage);
  await ensureLocalTessdata(langCodes);

  const worker = await createWorker(langCodes.join("+"), 1, {
    langPath: tessdataDir,
    cachePath: tesscacheDir,
    gzip: true,
  });

  try {
    const results: ExtractedPage[] = [];

    for (const [index, upload] of uploads.entries()) {
      await onPageStart?.({
        current: index + 1,
        total: uploads.length,
        upload,
      });

      const ocrResult = await worker.recognize(resolveRepoPath(upload.relativePath));
      const cleanedText = cleanExtractedText(ocrResult.data.text ?? "");
      const highlights = dedupeList(toLines(cleanedText).slice(0, 6));

      results.push({
        id: crypto.randomUUID(),
        uploadId: upload.id,
        sourceType: upload.sourceType,
        originalName: upload.originalName,
        relativePath: upload.relativePath,
        pageNumber: index + 1,
        rawText: ocrResult.data.text ?? "",
        cleanedText,
        confidence: Math.max(0, Math.min(100, Math.round(ocrResult.data.confidence ?? 0))),
        highlights,
      });
    }

    return results;
  } finally {
    await worker.terminate();
  }
}
