import path from "node:path";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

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

  const { data: file, error } = await getSupabaseAdmin()
    .storage.from("store-media")
    .download(filename);
  if (error) {
    if (error.statusCode === "404") {
      return new Response("Not found", { status: 404 });
    }
    throw error;
  }

  return new Response(await file.arrayBuffer(), {
    headers: {
      "Cache-Control": "public, max-age=31536000, immutable",
      "Content-Type": CONTENT_TYPES[path.extname(filename).toLowerCase()],
      "X-Content-Type-Options": "nosniff",
    },
  });
}
