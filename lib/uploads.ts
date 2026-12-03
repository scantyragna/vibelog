import { randomUUID } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

const ALLOWED_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif",
};

export function getUploadsDirectory(): string {
  const configured = process.env.UPLOADS_DIR;
  return configured
    ? path.resolve(configured)
    : path.join(process.cwd(), "public", "uploads");
}

export type UploadResult =
  | { ok: true; path: string }
  | { ok: false; error: string };

export async function saveImageUpload(file: File): Promise<UploadResult> {
  if (file.size === 0) {
    return { ok: false, error: "The selected file is empty." };
  }

  if (file.size > MAX_UPLOAD_BYTES) {
    return { ok: false, error: "Images must be 5 MB or smaller." };
  }

  const extension = ALLOWED_TYPES[file.type];
  if (!extension) {
    return {
      ok: false,
      error: "Use a JPG, PNG, WebP, GIF or AVIF image.",
    };
  }

  const directory = getUploadsDirectory();
  await mkdir(directory, { recursive: true });

  const fileName = `${randomUUID()}.${extension}`;
  const filePath = path.join(directory, fileName);

  const buffer = Buffer.from(await file.arrayBuffer());
  await writeFile(filePath, buffer);

  return { ok: true, path: `/uploads/${fileName}` };
}

export async function deleteUploadedImage(imagePath: string): Promise<void> {
  if (!imagePath.startsWith("/uploads/")) return;

  const fileName = imagePath.slice("/uploads/".length);
  if (!fileName || fileName.includes("..") || fileName.includes("/")) return;

  try {
    await unlink(path.join(getUploadsDirectory(), fileName));
  } catch {
    // The file may already have been removed; nothing to do.
  }
}

export function isValidImageSource(value: string): boolean {
  if (!value) return true;
  if (value.startsWith("/") && !value.startsWith("//")) return true;

  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}
