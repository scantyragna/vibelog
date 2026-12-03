import { createCipheriv, createDecipheriv, createHmac, randomBytes } from "node:crypto";

export type SocialPlatform = "Instagram" | "Facebook" | "TikTok" | "YouTube" | "LinkedIn";

export function createOAuthState(platform: SocialPlatform): string {
  return `${platform.toLowerCase()}.${randomBytes(24).toString("base64url")}`;
}

export function getOAuthConfiguration(platform: SocialPlatform, state: string): {
  configured: boolean;
  authorizeUrl: string | null;
  missing: string[];
} {
  const env = process.env;
  if (platform === "Instagram" || platform === "Facebook") {
    const missing = ["META_APP_ID", "META_APP_SECRET", "META_REDIRECT_URI"]
      .filter((key) => !env[key]);
    return {
      configured: missing.length === 0,
      authorizeUrl: missing.length === 0
        ? `https://www.facebook.com/v21.0/dialog/oauth?client_id=${encodeURIComponent(env.META_APP_ID!)}&redirect_uri=${encodeURIComponent(env.META_REDIRECT_URI!)}&state=${encodeURIComponent(state)}&scope=${encodeURIComponent("pages_show_list,pages_read_engagement,instagram_basic,instagram_content_publish")}`
        : null,
      missing,
    };
  }

  if (platform === "TikTok") {
    const missing = ["TIKTOK_CLIENT_KEY", "TIKTOK_CLIENT_SECRET", "TIKTOK_REDIRECT_URI"]
      .filter((key) => !env[key]);
    return {
      configured: missing.length === 0,
      authorizeUrl: missing.length === 0
        ? `https://www.tiktok.com/v2/auth/authorize/?client_key=${encodeURIComponent(env.TIKTOK_CLIENT_KEY!)}&response_type=code&scope=${encodeURIComponent("user.info.basic,video.publish")}&redirect_uri=${encodeURIComponent(env.TIKTOK_REDIRECT_URI!)}&state=${encodeURIComponent(state)}`
        : null,
      missing,
    };
  }

  if (platform === "YouTube") {
    const missing = ["GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET", "GOOGLE_REDIRECT_URI"]
      .filter((key) => !env[key]);
    return {
      configured: missing.length === 0,
      authorizeUrl: missing.length === 0
        ? `https://accounts.google.com/o/oauth2/v2/auth?client_id=${encodeURIComponent(env.GOOGLE_CLIENT_ID!)}&redirect_uri=${encodeURIComponent(env.GOOGLE_REDIRECT_URI!)}&response_type=code&scope=${encodeURIComponent("https://www.googleapis.com/auth/youtube.upload https://www.googleapis.com/auth/youtube.readonly")}&access_type=offline&prompt=consent&state=${encodeURIComponent(state)}`
        : null,
      missing,
    };
  }

  const missing = ["LINKEDIN_CLIENT_ID", "LINKEDIN_CLIENT_SECRET", "LINKEDIN_REDIRECT_URI"]
    .filter((key) => !env[key]);
  return {
    configured: missing.length === 0,
    authorizeUrl: missing.length === 0
      ? `https://www.linkedin.com/oauth/v2/authorization?response_type=code&client_id=${encodeURIComponent(env.LINKEDIN_CLIENT_ID!)}&redirect_uri=${encodeURIComponent(env.LINKEDIN_REDIRECT_URI!)}&scope=${encodeURIComponent("openid profile w_member_social")}&state=${encodeURIComponent(state)}`
      : null,
    missing,
  };
}

export function signOAuthState(state: string): string {
  const secret = process.env.OAUTH_TOKEN_ENCRYPTION_KEY;
  if (!secret) throw new Error("OAUTH_TOKEN_ENCRYPTION_KEY is not configured.");
  return createHmac("sha256", secret).update(state).digest("hex");
}

export function encryptOAuthToken(token: string): string {
  const secret = process.env.OAUTH_TOKEN_ENCRYPTION_KEY;
  if (!secret) throw new Error("OAUTH_TOKEN_ENCRYPTION_KEY is not configured.");
  const key = createHmac("sha256", secret).update("oauth-tokens").digest();
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(token, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString("base64url")}.${tag.toString("base64url")}.${encrypted.toString("base64url")}`;
}

export function decryptOAuthToken(value: string): string {
  const secret = process.env.OAUTH_TOKEN_ENCRYPTION_KEY;
  if (!secret) throw new Error("OAUTH_TOKEN_ENCRYPTION_KEY is not configured.");
  const [ivValue, tagValue, encryptedValue] = value.split(".");
  if (!ivValue || !tagValue || !encryptedValue) throw new Error("Invalid encrypted OAuth token.");
  const key = createHmac("sha256", secret).update("oauth-tokens").digest();
  const decipher = createDecipheriv("aes-256-gcm", key, Buffer.from(ivValue, "base64url"));
  decipher.setAuthTag(Buffer.from(tagValue, "base64url"));
  return Buffer.concat([
    decipher.update(Buffer.from(encryptedValue, "base64url")),
    decipher.final(),
  ]).toString("utf8");
}
