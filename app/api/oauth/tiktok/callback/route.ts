import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { encryptOAuthToken, signOAuthState } from "@/lib/oauth";

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const state = request.nextUrl.searchParams.get("state") ?? "";
  const error = request.nextUrl.searchParams.get("error_description") || request.nextUrl.searchParams.get("error");
  if (error) return NextResponse.redirect(new URL("/admin/ad-studio?oauth_error=" + encodeURIComponent(error), request.url));

  const db = getDb();
  const signedState = signOAuthState(state);
  if (!code || !(await db.prepare("SELECT 1 FROM social_connections WHERE oauth_state = ? AND status = 'pending'").get(signedState))) {
    return NextResponse.redirect(new URL("/admin/ad-studio?oauth_error=Invalid+or+expired+OAuth+state", request.url));
  }

  const clientKey = process.env.TIKTOK_CLIENT_KEY;
  const clientSecret = process.env.TIKTOK_CLIENT_SECRET;
  const redirectUri = process.env.TIKTOK_REDIRECT_URI;
  if (!clientKey || !clientSecret || !redirectUri) {
    return NextResponse.redirect(new URL("/admin/ad-studio?oauth_error=TikTok+OAuth+is+not+configured", request.url));
  }

  const tokenResponse = await fetch("https://open.tiktokapis.com/v2/oauth/token/", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_key: clientKey,
      client_secret: clientSecret,
      code,
      grant_type: "authorization_code",
      redirect_uri: redirectUri,
    }),
  });
  const tokenPayload = await tokenResponse.json() as {
    access_token?: string;
    refresh_token?: string;
    expires_in?: number;
    open_id?: string;
    error?: { message?: string };
  };
  if (!tokenResponse.ok || !tokenPayload.access_token) {
    return NextResponse.redirect(new URL("/admin/ad-studio?oauth_error=" + encodeURIComponent(tokenPayload.error?.message || "TikTok+authorization+failed"), request.url));
  }

  const expiresAt = tokenPayload.expires_in
    ? new Date(Date.now() + tokenPayload.expires_in * 1000).toISOString()
    : "";
  await db.prepare(`UPDATE social_connections SET status = 'connected', account_id = ?,
    access_token_encrypted = ?, refresh_token_encrypted = ?, expires_at = ?, oauth_state = '', connected_at = ?
    WHERE oauth_state = ?`).run(
      tokenPayload.open_id || "",
      encryptOAuthToken(tokenPayload.access_token),
      tokenPayload.refresh_token ? encryptOAuthToken(tokenPayload.refresh_token) : "",
      expiresAt,
      new Date().toISOString(),
      signedState
    );

  return NextResponse.redirect(new URL("/admin/ad-studio?oauth=connected", request.url));
}
