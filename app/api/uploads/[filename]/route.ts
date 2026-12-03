import { readFile } from "node:fs/promises";
import path from "node:path";
import { getUploadsDirectory } from "@/lib/uploads";

export const runtime = "nodejs";

const CONTENT_TYPES: Record<string, string> = {
  ".avif": "image/avif",
  ".gif": "image/gif",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".mov": "video/quicktime",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
};

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ filename: string }> }
): Promise<Response> {
  const { filename } = await params;
  if (!/^[\da-f-]{36}\.(avif|gif|jpe?g|png|webp|mov|mp4|webm)$/i.test(filename)) {
    return new Response("Not found", { status: 404 });
  }

  const directory = getUploadsDirectory();
  const filePath = path.resolve(directory, filename);
  if (!filePath.startsWith(`${directory}${path.sep}`)) {
    return new Response("Not found", { status: 404 });
  }

  let file: Buffer;
  try {
    file = await readFile(filePath);
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "ENOENT"
    ) {
      return new Response("Not found", { status: 404 });
    }
    throw error;
  }

  return new Response(new Uint8Array(file), {
    headers: {
      "Cache-Control": "public, max-age=31536000, immutable",
      "Content-Type": CONTENT_TYPES[path.extname(filename).toLowerCase()],
      "X-Content-Type-Options": "nosniff",
    },
  });
}
