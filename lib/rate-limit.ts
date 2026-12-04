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

  const existing = await db.prepare(
    `INSERT INTO auth_rate_limits (bucket, subject_hash, attempts, window_started_at)
     VALUES (?, ?, 1, ?)
     ON CONFLICT(bucket, subject_hash) DO UPDATE SET
       attempts = CASE
         WHEN auth_rate_limits.window_started_at <= ? THEN 1
         ELSE auth_rate_limits.attempts + 1
       END,
       window_started_at = CASE
         WHEN auth_rate_limits.window_started_at <= ? THEN EXCLUDED.window_started_at
         ELSE auth_rate_limits.window_started_at
       END
     RETURNING attempts, window_started_at`
  ).get(bucket, subjectHash, now, now - windowMs, now - windowMs) as
    | { attempts: number | string; window_started_at: number | string }
    | undefined;
  if (!existing) throw new Error("Rate-limit update did not return its state.");

  await db.prepare(
    "DELETE FROM auth_rate_limits WHERE bucket = ? AND window_started_at < ?"
  ).run(bucket, now - windowMs * 2);

  const attempts = Number(existing.attempts);
  const windowStartedAt = Number(existing.window_started_at);
  return attempts > maximum
    ? {
        allowed: false,
        retryAfterSeconds: Math.max(
          1,
          Math.ceil((windowMs - (now - windowStartedAt)) / 1000)
        ),
      }
    : { allowed: true, retryAfterSeconds: 0 };
}
