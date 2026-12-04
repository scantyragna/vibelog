"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

export type VoicemailMessageView = {
  id: string;
  sender_role: "owner" | "customer";
  audio_url: string;
  duration_seconds: number;
  heard_at: string | null;
  created_at: string;
};

type VoicemailThreadProps = {
  threadId: string | null;
  role: "owner" | "customer";
  accessToken?: string;
  messages: VoicemailMessageView[];
  title?: string;
};

export function VoicemailThread({
  threadId,
  role,
  accessToken = "",
  messages,
  title = "Voice negotiation",
}: VoicemailThreadProps) {
  const router = useRouter();
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const startedAtRef = useRef(0);
  const [recording, setRecording] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!threadId) return;
    fetch("/api/voicemail/messages/heard", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ threadId, role, accessToken }),
    }).catch(() => undefined);
  }, [threadId, role, accessToken]);

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  async function startRecording() {
    setError("");
    if (!threadId) {
      setError("Voicemail is not available yet.");
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      setError("Voice recording is not supported by this browser.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const preferredType = ["audio/webm", "audio/mp4", "audio/ogg"].find(
        (type) => MediaRecorder.isTypeSupported(type)
      );
      const recorder = preferredType
        ? new MediaRecorder(stream, { mimeType: preferredType })
        : new MediaRecorder(stream);
      const chunks: Blob[] = [];
      recorderRef.current = recorder;
      startedAtRef.current = Date.now();

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunks.push(event.data);
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
        const durationSeconds = Math.max(
          1,
          Math.min(120, Math.round((Date.now() - startedAtRef.current) / 1000))
        );
        const blob = new Blob(chunks, { type: recorder.mimeType || "audio/webm" });
        await sendRecording(blob, durationSeconds);
      };
      recorder.start();
      setRecording(true);
    } catch {
      setError("Microphone access was not granted.");
    }
  }

  function stopRecording() {
    if (recorderRef.current?.state !== "inactive") {
      recorderRef.current?.stop();
    }
    setRecording(false);
  }

  async function sendRecording(blob: Blob, durationSeconds: number) {
    setSending(true);
    setError("");
    try {
      const form = new FormData();
      form.set("threadId", threadId ?? "");
      form.set("role", role);
      form.set("accessToken", accessToken);
      form.set("durationSeconds", String(durationSeconds));
      form.set("audio", blob, `voicemail.${blob.type.includes("mp4") ? "mp4" : blob.type.includes("ogg") ? "ogg" : "webm"}`);

      const response = await fetch("/api/voicemail/messages", {
        method: "POST",
        body: form,
      });
      const payload = await response.json() as { error?: string };
      if (!response.ok) throw new Error(payload.error || "Could not send the voicemail.");
      router.refresh();
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "Could not send the voicemail.");
    } finally {
      setSending(false);
    }
  }

  return (
    <section className="panel voicemail-panel">
      <div className="panel-head">
        <h2>{title}</h2>
        <span className="muted small">{messages.length} voice {messages.length === 1 ? "note" : "notes"}</span>
      </div>
      <div className="panel-body">
        {messages.length > 0 ? (
          <div className="voicemail-list">
            {messages.map((message) => (
              <div className="voicemail-item" key={message.id}>
                <div className="voicemail-meta">
                  <strong>{message.sender_role === "owner" ? "Store" : "Customer"}</strong>
                  <span>
                    {message.duration_seconds > 0 ? `${message.duration_seconds}s ? ` : ""}
                    {new Date(message.created_at).toLocaleString()}
                  </span>
                </div>
                <audio controls preload="metadata" src={message.audio_url}>
                  Your browser does not support audio playback.
                </audio>
              </div>
            ))}
          </div>
        ) : (
          <p className="muted small voicemail-empty">
            No voice notes yet. Record one to continue the conversation.
          </p>
        )}

        {error ? <div className="alert alert-error voicemail-error">{error}</div> : null}

        <div className="voicemail-actions">
          {recording ? (
            <button type="button" className="btn btn-danger" onClick={stopRecording}>
              Stop &amp; send
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-primary"
              onClick={startRecording}
              disabled={sending || !threadId}
            >
              {sending ? "Sending..." : "Record voicemail"}
            </button>
          )}
          <span className="help">Up to 120 seconds ? private between both parties</span>
        </div>
      </div>
    </section>
  );
}
