export const runtime = "nodejs";

import { getCurrentUser } from "@/lib/auth";
import { getVoicemailThread } from "@/lib/voicemail";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

export async function POST(request: Request): Promise<Response> {
  try {
    const body = await request.json() as {
      threadId?: string;
      role?: "owner" | "customer";
      accessToken?: string;
    };
    const threadId = String(body.threadId ?? "");
    const role = body.role;
    if (!threadId || (role !== "owner" && role !== "customer")) {
      return Response.json({ error: "Invalid request." }, { status: 400 });
    }

    let ownerId: number | null = null;
    if (role === "owner") {
      const user = await getCurrentUser();
      if (!user) {
        return Response.json({ error: "Sign in to access this voicemail." }, { status: 401 });
      }
      ownerId = user.id;
    }
    const thread = await getVoicemailThread(
      threadId,
      role,
      ownerId,
      role === "customer" ? String(body.accessToken ?? "") : null
    );
    if (!thread) {
      return Response.json({ error: "Access denied." }, { status: 403 });
    }

    const senderRole = role === "owner" ? "customer" : "owner";
    const supabase = getSupabaseAdmin();
    const { error } = await supabase
      .from("voicemail_messages")
      .update({ heard_at: new Date().toISOString() })
      .eq("thread_id", threadId)
      .eq("sender_role", senderRole)
      .is("heard_at", null);
    if (error) throw error;
    return Response.json({ ok: true });
  } catch (error) {
    console.error("Failed to mark voicemail heard:", error);
    return Response.json({ error: "Could not update the voicemail." }, { status: 500 });
  }
}
