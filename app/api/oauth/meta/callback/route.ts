import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { encryptOAuthToken, signOAuthState } from "@/lib/oauth";

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const state = request.nextUrl.searchParams.get("state") ?? "";
  const error = request.nextUrl.searchParams.get("error_description");
  if (error) return NextResponse.redirect(new URL("/admin/ad-studio?oauth_error=" + encodeURIComponent(error), request.url));

  const db = getDb();
  const signedState = signOAuthState(state);
  const connection = await db.prepare("SELECT platform FROM social_connections WHERE oauth_state = ? AND status = 'pending'").get(signedState);
  if (!code || !connection) {
    return NextResponse.redirect(new URL("/admin/ad-studio?oauth_error=Invalid+or+expired+OAuth+state", request.url));
  }

  const appId = process.env.META_APP_ID;
  const appSecret = process.env.META_APP_SECRET;
  const redirectUri = process.env.META_REDIRECT_URI;
  if (!appId || !appSecret || !redirectUri) {
    return NextResponse.redirect(new URL("/admin/ad-studio?oauth_error=Meta+OAuth+is+not+configured", request.url));
  }

  const tokenResponse = await fetch(`https://graph.facebook.com/v21.0/oauth/access_token?` + new URLSearchParams({
    client_id: appId,
    client_secret: appSecret,
    redirect_uri: redirectUri,
    code,
  }));
  const tokenPayload = await tokenResponse.json() as { access_token?: string; expires_in?: number; error?: { message?: string } };
  if (!tokenResponse.ok || !tokenPayload.access_token) {
    return NextResponse.redirect(new URL("/admin/ad-studio?oauth_error=" + encodeURIComponent(tokenPayload.error?.message || "Meta+authorization+failed"), request.url));
  }

  const exchange = await fetch(`https://graph.facebook.com/v21.0/me/accounts?` + new URLSearchParams({
    fields: "id,name,access_token",
    access_token: tokenPayload.access_token,
  }));
  const accountPayload = await exchange.json() as { data?: Array<{ id: string; name: string; access_token: string }> };
  const page = accountPayload.data?.[0];
  const expiresAt = tokenPayload.expires_in
    ? new Date(Date.now() + tokenPayload.expires_in * 1000).toISOString()
    : "";

  const igResponse = page?.id
    ? await fetch(`https://graph.facebook.com/v21.0/${encodeURIComponent(page.id)}?` + new URLSearchParams({
        fields: "instagram_business_account{id,name,username}",
        access_token: page.access_token,
      }))
    : null;
  const igPayload = igResponse ? await igResponse.json() as {
    instagram_business_account?: { id: string; name?: string; username?: string };
  } : {};

  await db.prepare(`UPDATE social_connections SET status = 'connected', handle = ?, account_id = ?,
    access_token_encrypted = ?, expires_at = ?, oauth_state = '', connected_at = ?
    WHERE oauth_state = ?`).run(
      page?.name || igPayload.instagram_business_account?.name || "Meta account",
      igPayload.instagram_business_account?.id || page?.id || "",
      encryptOAuthToken(page?.access_token || tokenPayload.access_token),
      expiresAt,
      new Date().toISOString(),
      signedState
    );

  return NextResponse.redirect(new URL("/admin/ad-studio?oauth=connected", request.url));
}
