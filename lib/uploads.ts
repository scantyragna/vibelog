import { randomUUID } from "node:crypto";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

const IMAGE_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif",
};

const MEDIA_TYPES: Record<string, string> = {
  ...IMAGE_TYPES,
  "video/mp4": "mp4",
  "video/webm": "webm",
  "video/quicktime": "mov",
};

const STORE_MEDIA_BUCKET = "store-media";
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_MEDIA_BYTES = 50 * 1024 * 1024;

export type UploadResult =
  | { ok: true; path: string }
  | { ok: false; error: string };

async function uploadToStoreMedia(
  file: File,
  extension: string
): Promise<UploadResult> {
  const fileName = `${randomUUID()}.${extension}`;
  const { error } = await getSupabaseAdmin()
    .storage.from(STORE_MEDIA_BUCKET)
    .upload(fileName, Buffer.from(await file.arrayBuffer()), {
      contentType: file.type,
      cacheControl: "31536000",
      upsert: false,
    });

  if (error) {
    return { ok: false, error: "The upload could not be stored. Please try again." };
  }

  return { ok: true, path: `/uploads/${fileName}` };
}

export async function saveImageUpload(file: File): Promise<UploadResult> {
  if (file.size === 0) {
    return { ok: false, error: "The selected file is empty." };
  }

  if (file.size > MAX_IMAGE_BYTES) {
    return { ok: false, error: "Images must be 5 MB or smaller." };
  }

  const extension = IMAGE_TYPES[file.type];
  if (!extension) {
    return {
      ok: false,
      error: "Use a JPG, PNG, WebP, GIF or AVIF image.",
    };
  }

  return uploadToStoreMedia(file, extension);
}

export async function saveAdMediaUpload(file: File): Promise<UploadResult> {
  if (file.size === 0) {
    return { ok: false, error: "The selected file is empty." };
  }

  if (file.size > MAX_MEDIA_BYTES) {
    return { ok: false, error: "Ad media must be 50 MB or smaller." };
  }

  const extension = MEDIA_TYPES[file.type];
  if (!extension) {
    return { ok: false, error: "Use JPG, PNG, WebP, AVIF, MP4, WebM or MOV." };
  }

  return uploadToStoreMedia(file, extension);
}

export async function deleteUploadedImage(imagePath: string): Promise<void> {
  if (!imagePath.startsWith("/uploads/")) return;

  const fileName = imagePath.slice("/uploads/".length);
  if (!/^[\da-f-]{36}\.(avif|gif|jpe?g|png|webp|mov|mp4|webm)$/i.test(fileName)) {
    return;
  }

  const { error } = await getSupabaseAdmin()
    .storage.from(STORE_MEDIA_BUCKET)
    .remove([fileName]);
  if (error) {
    throw new Error(`Could not delete uploaded media: ${error.message}`);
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
