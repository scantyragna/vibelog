import { createHmac } from "node:crypto";
import { headers } from "next/headers";
import { getDb } from "@/lib/db";

type RateLimit = {
  allowed: boolean;
  retryAfterSeconds: number;
};

export async function consumeAuthRateLimit(
  bucket: "login" | "signup",
  maximum: number,
  windowMs: number
): Promise<RateLimit> {
  const requestHeaders = await headers();
  const forwardedFor = requestHeaders.get("x-forwarded-for");
  const clientIp =
    forwardedFor?.split(",")[0]?.trim() ||
    requestHeaders.get("x-real-ip") ||
    "unknown";
  const secret =
    process.env.AUTH_RATE_LIMIT_SECRET ||
    (process.env.NODE_ENV === "production" ? "" : "local-development-only");
  if (!secret) {
    throw new Error("AUTH_RATE_LIMIT_SECRET is required in production.");
  }

  const subjectHash = createHmac("sha256", secret)
    .update(clientIp)
    .digest("hex");
  const now = Date.now();
  const db = getDb();

  db.exec("BEGIN IMMEDIATE");
  try {
    const existing = db.prepare(
      "SELECT attempts, window_started_at FROM auth_rate_limits WHERE bucket = ? AND subject_hash = ?"
    ).get(bucket, subjectHash) as
      | { attempts: number; window_started_at: number }
      | undefined;

    if (existing && now - existing.window_started_at < windowMs) {
      if (existing.attempts >= maximum) {
        db.exec("COMMIT");
        return {
          allowed: false,
          retryAfterSeconds: Math.max(
            1,
            Math.ceil((windowMs - (now - existing.window_started_at)) / 1000)
          ),
        };
      }

      db.prepare(
        "UPDATE auth_rate_limits SET attempts = attempts + 1 WHERE bucket = ? AND subject_hash = ?"
      ).run(bucket, subjectHash);
    } else {
      db.prepare(
        `INSERT INTO auth_rate_limits (bucket, subject_hash, attempts, window_started_at)
         VALUES (?, ?, 1, ?)
         ON CONFLICT(bucket, subject_hash) DO UPDATE SET attempts = 1, window_started_at = excluded.window_started_at`
      ).run(bucket, subjectHash, now);
    }

    db.prepare(
      "DELETE FROM auth_rate_limits WHERE bucket = ? AND window_started_at < ?"
    ).run(bucket, now - windowMs * 2);
    db.exec("COMMIT");
    return { allowed: true, retryAfterSeconds: 0 };
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}
