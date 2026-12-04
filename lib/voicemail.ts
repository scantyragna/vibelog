import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";

export type VoicemailThread = {
  id: string;
  kind: "order" | "inquiry";
  reference: string;
  owner_id: number;
  participant_email: string;
  access_token: string;
  created_at: string;
  updated_at: string;
};

export type VoicemailMessage = {
  id: string;
  thread_id: string;
  sender_role: "owner" | "customer";
  audio_path: string;
  mime_type: string;
  byte_size: number;
  duration_seconds: number;
  heard_at: string | null;
  created_at: string;
};

export function getSupabaseAdmin(): SupabaseClient {
  const url = process.env.SUPABASE_URL?.trim();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !serviceRoleKey) {
    throw new Error("Supabase voicemail is not configured.");
  }
  return createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function ensureVoicemailThread(input: {
  kind: "order" | "inquiry";
  reference: string;
  ownerId: number;
  participantEmail: string;
  accessToken: string;
}): Promise<VoicemailThread | null> {
  try {
    const supabase = getSupabaseAdmin();
    const existing = await supabase
      .from("voicemail_threads")
      .select("*")
      .eq("kind", input.kind)
      .eq("reference", input.reference)
      .maybeSingle();

    if (existing.error) throw existing.error;
    if (existing.data) {
      return existing.data as VoicemailThread;
    }

    const inserted = await supabase
      .from("voicemail_threads")
      .insert({
        kind: input.kind,
        reference: input.reference,
        owner_id: input.ownerId,
        participant_email: input.participantEmail.trim().toLowerCase(),
        access_token: input.accessToken,
      })
      .select("*")
      .single();
    if (inserted.error) throw inserted.error;
    return inserted.data as VoicemailThread;
  } catch (error) {
    console.error("Voicemail thread unavailable:", error);
    return null;
  }
}

export async function getVoicemailThread(
  threadId: string,
  role: "owner" | "customer",
  ownerId: number | null,
  accessToken: string | null
): Promise<VoicemailThread | null> {
  const supabase = getSupabaseAdmin();
  let query = supabase.from("voicemail_threads").select("*").eq("id", threadId);
  if (role === "owner") {
    if (ownerId === null) return null;
    query = query.eq("owner_id", ownerId);
  } else {
    if (!accessToken) return null;
    query = query.eq("access_token", accessToken);
  }
  const { data, error } = await query.maybeSingle();
  if (error || !data) return null;
  return data as VoicemailThread;
}

export async function getVoicemailMessages(threadId: string): Promise<
  Array<VoicemailMessage & { audio_url: string }>
> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("voicemail_messages")
    .select("*")
    .eq("thread_id", threadId)
    .order("created_at", { ascending: true });
  if (error) throw error;

  const messages: Array<VoicemailMessage & { audio_url: string }> = [];
  for (const message of (data ?? []) as VoicemailMessage[]) {
    const signed = await supabase.storage
      .from("voicemail")
      .createSignedUrl(message.audio_path, 300);
    if (signed.error || !signed.data?.signedUrl) continue;
    messages.push({ ...message, audio_url: signed.data.signedUrl });
  }
  return messages;
}

export function voicemailFileExtension(mimeType: string): string {
  const extensions: Record<string, string> = {
    "audio/webm": "webm",
    "audio/mp4": "mp4",
    "audio/ogg": "ogg",
    "audio/mpeg": "mp3",
  };
  return extensions[mimeType] ?? "";
}

export function voicemailFileName(threadId: string, mimeType: string): string {
  const extension = voicemailFileExtension(mimeType);
  return `${threadId}/${randomUUID()}.${extension}`;
}
