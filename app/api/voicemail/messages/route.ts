export const runtime = "nodejs";

import { getCurrentUser } from "@/lib/auth";
import {
  getVoicemailThread,
  voicemailFileName,
  voicemailFileExtension,
} from "@/lib/voicemail";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

export async function POST(request: Request): Promise<Response> {
  let threadId = "";
  let role: "owner" | "customer" | "" = "";
  let accessToken = "";
  let durationSeconds = 0;

  try {
    const form = await request.formData();
    threadId = String(form.get("threadId") ?? "");
    role = String(form.get("role") ?? "") as "owner" | "customer";
    accessToken = String(form.get("accessToken") ?? "");
    durationSeconds = Math.min(
      120,
      Math.max(0, Number(form.get("durationSeconds") ?? 0))
    );
    const audio = form.get("audio");
    if (!(audio instanceof File)) {
      return Response.json({ error: "Record a voicemail first." }, { status: 400 });
    }
    if (!threadId || (role !== "owner" && role !== "customer")) {
      return Response.json({ error: "Invalid voicemail request." }, { status: 400 });
    }
    if (audio.size < 1 || audio.size > 5 * 1024 * 1024) {
      return Response.json({ error: "The voicemail must be 5 MB or smaller." }, { status: 400 });
    }
    if (!voicemailFileExtension(audio.type)) {
      return Response.json({ error: "Unsupported audio format." }, { status: 400 });
    }

    let ownerId: number | null = null;
    if (role === "owner") {
      const user = await getCurrentUser();
      if (!user) {
        return Response.json({ error: "Sign in to send a voicemail." }, { status: 401 });
      }
      ownerId = user.id;
    }
    const thread = await getVoicemailThread(
      threadId,
      role,
      ownerId,
      role === "customer" ? accessToken : null
    );
    if (!thread) {
      return Response.json({ error: "You do not have access to this conversation." }, { status: 403 });
    }

    const supabase = getSupabaseAdmin();
    const audioPath = voicemailFileName(threadId, audio.type);
    const uploaded = await supabase.storage
      .from("voicemail")
      .upload(audioPath, await audio.arrayBuffer(), {
        contentType: audio.type,
        upsert: false,
      });
    if (uploaded.error) throw uploaded.error;

    const inserted = await supabase
      .from("voicemail_messages")
      .insert({
        thread_id: threadId,
        sender_role: role,
        audio_path: audioPath,
        mime_type: audio.type,
        byte_size: audio.size,
        duration_seconds: durationSeconds,
      })
      .select("id")
      .single();
    if (inserted.error) {
      await supabase.storage.from("voicemail").remove([audioPath]);
      throw inserted.error;
    }

    await supabase
      .from("voicemail_threads")
      .update({ updated_at: new Date().toISOString() })
      .eq("id", threadId);

    return Response.json({ ok: true, id: inserted.data.id });
  } catch (error) {
    console.error("Failed to upload voicemail:", error);
    return Response.json(
      { error: "The voicemail could not be sent. Please try again." },
      { status: 500 }
    );
  }
}
