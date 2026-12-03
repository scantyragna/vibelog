"use server";

import { revalidatePath } from "next/cache";
import { randomUUID } from "node:crypto";
import { createOAuthState, decryptOAuthToken, getOAuthConfiguration, signOAuthState, type SocialPlatform } from "@/lib/oauth";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { requireAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { getUploadsDirectory } from "@/lib/uploads";
import { getPublicBaseUrl } from "@/lib/public-url";
import { chatWithGroq, parseJsonObject } from "@/lib/ai/groq";

export type BrandBrief = {
  hero_title: string;
  hero_text: string;
  about_text: string;
  announcement: string;
  design_direction: "editorial" | "warm" | "modern" | "boutique" | "utility";
  section_order: string[];
};

export type AdDraft = {
  id?: number;
  platform: "Instagram" | "Facebook" | "TikTok";
  headline: string;
  body: string;
  call_to_action: string;
  hashtags: string[];
  image_url: string;
  product_id: number | null;
  status?: "draft" | "approved" | "scheduled" | "published" | "failed";
};

export async function generateBrandBrief(input: {
  audience: string;
  personality: string;
  offer: string;
  differentiator: string;
}): Promise<{ ok: true; brief: BrandBrief } | { ok: false; error: string }> {
  const user = await requireAdmin();
  const settings = getSettings(user.id);

  try {
    const content = await chatWithGroq([
      {
        role: "system",
        content:
          "You are a senior local-business brand designer. Create a useful, human homepage for a real small business. " +
          "Never use AI-sounding phrases, hype, or invented facts. Return strict JSON with keys: hero_title, hero_text, about_text, " +
          "announcement, design_direction, section_order. design_direction must be editorial, warm, modern, boutique, or utility. " +
          "section_order must contain 3-6 strings from: hero, featured_products, services, about, trust, contact. " +
          "Keep hero_title under 70 characters, hero_text under 240 characters, about_text under 600 characters, and announcement under 140 characters.",
      },
      {
        role: "user",
        content: JSON.stringify({
          store_name: settings.store_name,
          business_type: settings.business_type,
          brand_tag: settings.brand_tag,
          tagline: settings.tagline,
          primary_color: settings.theme_primary,
          accent_color: settings.theme_accent,
          ...input,
        }),
      },
    ], 0.55);

    const brief = parseJsonObject<BrandBrief>(content);
    if (!brief.hero_title || !brief.hero_text || !brief.about_text) {
      throw new Error("The generated brand brief was incomplete.");
    }
    return { ok: true, brief };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Could not generate the brand brief.",
    };
  }
}

export async function getAdStudioData() {
  const user = await requireAdmin();
  const db = getDb();
  const products = db.prepare(`SELECT p.id, p.name, p.slug, p.description, p.price_cents,
    p.compare_at_cents, p.image, p.unit_label, p.turnaround, p.featured,
    c.name AS category_name
    FROM products p LEFT JOIN categories c ON c.id = p.category_id
    WHERE p.owner_id = ? AND p.published = 1 ORDER BY p.featured DESC, p.updated_at DESC`).all(user.id);
  const categories = db.prepare("SELECT id, name, description FROM categories WHERE owner_id = ? ORDER BY sort_order, name").all(user.id);
  const creatives = db.prepare("SELECT * FROM ad_creatives WHERE owner_id = ? ORDER BY created_at DESC LIMIT 30").all(user.id);
  const media = db.prepare("SELECT * FROM ad_media WHERE owner_id = ? ORDER BY created_at DESC").all(user.id);
  const connections = db.prepare("SELECT * FROM social_connections WHERE owner_id = ? ORDER BY platform").all(user.id);
  return {
    products: JSON.parse(JSON.stringify(products)) as Record<string, unknown>[],
    categories: JSON.parse(JSON.stringify(categories)) as Record<string, unknown>[],
    creatives: JSON.parse(JSON.stringify(creatives)).map((creative: Record<string, unknown>) => ({
      ...creative,
      hashtags: JSON.parse(String(creative.hashtags || "[]")) as string[],
    })) as AdDraft[],
    media: JSON.parse(JSON.stringify(media)) as Array<{ id: number; name: string; media_type: string; path: string; created_at: string }>,
    connections: JSON.parse(JSON.stringify(connections)) as Array<{ platform: string; handle: string; status: string; auto_post: number }>,
  };
}

export async function saveAdMedia(formData: FormData): Promise<{ ok: true } | { ok: false; error: string }> {
  const user = await requireAdmin();
  const file = formData.get("ad_media");
  if (!(file instanceof File) || file.size === 0) return { ok: false, error: "Choose an image or video to upload." };
  if (file.size > 50 * 1024 * 1024) return { ok: false, error: "Ad media must be 50 MB or smaller." };

  const mediaType = file.type.startsWith("video/") ? "video" : file.type.startsWith("image/") ? "image" : null;
  if (!mediaType) return { ok: false, error: "Upload an image or video file." };

  const extensionMap: Record<string, string> = {
    "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp",
    "video/mp4": "mp4", "video/webm": "webm", "video/quicktime": "mov",
  };
  const extension = extensionMap[file.type];
  if (!extension) return { ok: false, error: "Use JPG, PNG, WebP, MP4, WebM or MOV." };

  const directory = getUploadsDirectory();
  await mkdir(directory, { recursive: true });
  const fileName = `${randomUUID()}.${extension}`;
  await writeFile(path.join(directory, fileName), Buffer.from(await file.arrayBuffer()));

  getDb().prepare("INSERT INTO ad_media (owner_id, name, media_type, path) VALUES (?, ?, ?, ?)")
    .run(user.id, file.name, mediaType, `/uploads/${fileName}`);
  revalidatePath("/admin/ad-studio");
  return { ok: true };
}

export async function startSocialConnection(formData: FormData): Promise<{ ok: true; url: string } | { ok: false; error: string }> {
  const user = await requireAdmin();
  const platform = String(formData.get("platform") ?? "") as SocialPlatform;
  if (!["Instagram", "Facebook", "TikTok", "YouTube", "LinkedIn"].includes(platform)) {
    return { ok: false, error: "Choose a supported platform." };
  }

  const state = createOAuthState(platform);
  const provider = getOAuthConfiguration(platform, state);
  if (!provider.configured || !provider.authorizeUrl) {
    return {
      ok: false,
      error: `Developer setup is missing: ${provider.missing.join(", ")}.`,
    };
  }

  getDb().prepare(`INSERT INTO social_connections (owner_id, platform, handle, status, oauth_state)
    VALUES (?, ?, '', 'pending', ?) ON CONFLICT(owner_id, platform) DO UPDATE SET status = 'pending', oauth_state = excluded.oauth_state`)
    .run(user.id, platform, signOAuthState(state));

  return { ok: true, url: provider.authorizeUrl };
}

export async function saveSocialConnection(formData: FormData): Promise<{ ok: true } | { ok: false; error: string }> {
  const user = await requireAdmin();
  const platform = String(formData.get("platform") ?? "");
  const handle = String(formData.get("handle") ?? "").trim();
  const autoPost = formData.get("auto_post") === "on" ? 1 : 0;
  if (!["Instagram", "Facebook", "TikTok"].includes(platform)) return { ok: false, error: "Choose a supported platform." };

  getDb().prepare(`INSERT INTO social_connections (owner_id, platform, handle, status, auto_post)
    VALUES (?, ?, ?, 'pending', ?) ON CONFLICT(owner_id, platform) DO UPDATE SET handle = excluded.handle, auto_post = excluded.auto_post`)
    .run(user.id, platform, handle, autoPost);
  revalidatePath("/admin/ad-studio");
  return { ok: true };
}

export async function publishAd(adId: number): Promise<{ ok: true; message: string } | { ok: false; error: string }> {
  const user = await requireAdmin();
  const db = getDb();
  const ad = db.prepare("SELECT * FROM ad_creatives WHERE id = ? AND owner_id = ?").get(adId, user.id) as
    | (Record<string, unknown> & { platform: string; headline: string; body: string; call_to_action: string; image_url: string })
    | undefined;
  if (!ad) return { ok: false, error: "This ad draft could not be found." };

  const connection = db.prepare("SELECT * FROM social_connections WHERE owner_id = ? AND platform = ?").get(user.id, ad.platform) as
    | (Record<string, unknown> & { status: string; account_id: string; access_token_encrypted: string; handle: string })
    | undefined;
  if (!connection || connection.status !== "connected" || !connection.access_token_encrypted) {
    return { ok: false, error: `Connect ${ad.platform} before posting.` };
  }

  let accessToken: string;
  try {
    accessToken = decryptOAuthToken(String(connection.access_token_encrypted));
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "The account token is unavailable." };
  }

  const caption = [String(ad.headline), String(ad.body), String(ad.call_to_action)]
    .filter(Boolean)
    .join("\n\n");

  try {
    let providerPostId = "";

    if (ad.platform === "Facebook") {
      if (!connection.account_id) return { ok: false, error: "The Facebook Page ID is missing. Reconnect the account." };
      const response = await fetch(`https://graph.facebook.com/v21.0/${encodeURIComponent(connection.account_id)}/feed`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: caption, access_token: accessToken }),
      });
      const payload = await response.json() as { id?: string; error?: { message?: string } };
      if (!response.ok || !payload.id) throw new Error(payload.error?.message || "Facebook rejected the post.");
      providerPostId = payload.id;
    } else if (ad.platform === "Instagram") {
      const publicBase = getPublicBaseUrl();
      const imageUrl = String(ad.image_url || "");
      if (!imageUrl) throw new Error("Instagram posting needs an uploaded image or product image.");
      const absoluteImageUrl = /^https?:\/\//i.test(imageUrl)
        ? imageUrl
        : new URL(imageUrl, publicBase).toString();
      if (!connection.account_id) throw new Error("The Instagram account ID is missing. Reconnect the account.");

      const containerResponse = await fetch(`https://graph.facebook.com/v21.0/${encodeURIComponent(connection.account_id)}/media`, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ image_url: absoluteImageUrl, caption, access_token: accessToken }),
      });
      const container = await containerResponse.json() as { id?: string; error?: { message?: string } };
      if (!containerResponse.ok || !container.id) throw new Error(container.error?.message || "Instagram rejected the media container.");

      const publishResponse = await fetch(`https://graph.facebook.com/v21.0/${encodeURIComponent(connection.account_id)}/media_publish`, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ creation_id: container.id, access_token: accessToken }),
      });
      const published = await publishResponse.json() as { id?: string; error?: { message?: string } };
      if (!publishResponse.ok || !published.id) throw new Error(published.error?.message || "Instagram did not publish the media.");
      providerPostId = published.id;
    } else if (ad.platform === "LinkedIn") {
      if (!connection.account_id) throw new Error("The LinkedIn member ID is missing. Reconnect the account.");
      const response = await fetch("https://api.linkedin.com/rest/posts", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
          "Linkedin-Version": "202601",
          "X-Restli-Protocol-Version": "2.0.0",
        },
        body: JSON.stringify({
          author: `urn:li:person:${connection.account_id}`,
          commentary: caption,
          visibility: "PUBLIC",
          distribution: { feedDistribution: "MAIN_FEED", targetEntities: [], thirdPartyDistributionChannels: [] },
          lifecycleState: "PUBLISHED",
          isReshareDisabledByAllow: false,
        }),
      });
      const providerPostIdHeader = response.headers.get("x-restli-id") || "";
      if (!response.ok) throw new Error(await response.text());
      providerPostId = providerPostIdHeader;
    } else {
      throw new Error(`${ad.platform} manual posting requires provider-specific upload setup. OAuth connection alone is not enough.`);
    }

    db.prepare("UPDATE ad_creatives SET status = 'published', published_at = ?, scheduled_at = '' WHERE id = ? AND owner_id = ?")
      .run(new Date().toISOString(), adId, user.id);
    revalidatePath("/admin/ad-studio");
    return { ok: true, message: providerPostId ? `Posted successfully: ${providerPostId}` : "Posted successfully." };
  } catch (error) {
    db.prepare("UPDATE ad_creatives SET status = 'failed' WHERE id = ? AND owner_id = ?").run(adId, user.id);
    revalidatePath("/admin/ad-studio");
    return { ok: false, error: error instanceof Error ? error.message : `${ad.platform} rejected the post.` };
  }
}

export async function applyBrandBrief(brief: BrandBrief): Promise<{ ok: true } | { ok: false; error: string }> {
  const user = await requireAdmin();
  const allowedDirections = ["editorial", "warm", "modern", "boutique", "utility"];
  if (!allowedDirections.includes(brief.design_direction)) {
    return { ok: false, error: "Choose a valid design direction." };
  }

  const db = getDb();
  const values = [
    brief.hero_title.slice(0, 140),
    brief.hero_text.slice(0, 500),
    brief.about_text.slice(0, 4000),
    brief.announcement.slice(0, 200),
    new Date().toISOString(),
  ];
  const store = db.prepare("SELECT id FROM stores WHERE owner_id = ?").get(user.id);
  if (store) {
    db.prepare(
      `UPDATE stores SET hero_title = ?, hero_text = ?, about_text = ?, announcement = ?, updated_at = ?
       WHERE owner_id = ?`
    ).run(...values, user.id);
  } else {
    db.prepare(
      `UPDATE settings SET hero_title = ?, hero_text = ?, about_text = ?, announcement = ?, updated_at = ?
       WHERE id = 1`
    ).run(...values);
  }

  revalidatePath("/", "layout");
  revalidatePath("/admin/settings");
  return { ok: true };
}

export async function generateAdDrafts(input: {
  promotion: string;
  goal: string;
  productId?: number;
}): Promise<{ ok: true; ads: AdDraft[] } | { ok: false; error: string }> {
  const user = await requireAdmin();
  const settings = getSettings(user.id);

  try {
    const db = getDb();
    const products = db.prepare(`SELECT p.*, c.name AS category_name
      FROM products p LEFT JOIN categories c ON c.id = p.category_id
      WHERE p.owner_id = ? AND p.published = 1 ORDER BY p.featured DESC, p.updated_at DESC`).all(user.id) as Array<Record<string, unknown>>;
    const selectedProduct = input.productId
      ? products.find((product) => Number(product.id) === input.productId)
      : products[0];

    const content = await chatWithGroq([
      {
        role: "system",
        content:
          "Create one concise organic social post draft for Instagram, Facebook, and TikTok for a real local business. " +
          "Use only the supplied product facts, price, category, and store details. Do not invent offers, prices, availability, reviews, deadlines, or urgency. " +
          "Return strict JSON with an ads array. Each item: platform, headline, body, call_to_action, hashtags. Keep headline under 70 characters, " +
          "body under 220 characters, and 3-8 relevant hashtags. Use local, credible language.",
      },
      {
        role: "user",
        content: JSON.stringify({
          store_name: settings.store_name,
          business_type: settings.business_type,
          address: settings.address,
          currency: settings.currency,
          selected_product: selectedProduct ? {
            id: selectedProduct.id,
            name: selectedProduct.name,
            category: selectedProduct.category_name,
            description: selectedProduct.description,
            price_cents: selectedProduct.price_cents,
            compare_at_cents: selectedProduct.compare_at_cents,
            image: selectedProduct.image,
            unit_label: selectedProduct.unit_label,
            turnaround: selectedProduct.turnaround,
          } : null,
          catalog_size: products.length,
          ...input,
        }),
      },
    ], 0.65);

    const payload = parseJsonObject<{ ads: AdDraft[] }>(content);
    if (!Array.isArray(payload.ads) || payload.ads.length === 0) {
      throw new Error("The ad drafts were incomplete.");
    }

    const ads = payload.ads.map((ad) => ({
      ...ad,
      image_url: selectedProduct?.image ? String(selectedProduct.image) : "",
      product_id: selectedProduct ? Number(selectedProduct.id) : null,
      status: "draft" as const,
      hashtags: Array.isArray(ad.hashtags) ? ad.hashtags : [],
    }));

    const insert = db.prepare(`INSERT INTO ad_creatives
      (owner_id, platform, headline, body, call_to_action, hashtags, image_url, product_id, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'draft')`);
    const ids = ads.map((ad) => {
      const result = insert.run(
        user.id,
        ad.platform,
        ad.headline,
        ad.body,
        ad.call_to_action,
        JSON.stringify(ad.hashtags),
        ad.image_url,
        ad.product_id
      );
      return Number(result.lastInsertRowid);
    });

    return { ok: true, ads: ads.map((ad, index) => ({ ...ad, id: ids[index] })) };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Could not generate ad drafts.",
    };
  }
}
