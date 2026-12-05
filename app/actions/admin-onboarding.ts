"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { chatWithGroq, parseJsonObject } from "@/lib/ai/groq";
import { saveImageUpload } from "@/lib/uploads";
import { getStorefrontUrl } from "@/lib/public-url";
import {
  getCommonsImagesByIds,
  searchCommonsImages,
  type CommonsImageSuggestion,
} from "@/lib/commons-images";
import { STOREFRONT_LAYOUTS, type StorefrontLayout } from "@/lib/storefront-design";

const STOREFRONT_SECTIONS = [
  "featured_products",
  "about",
  "contact",
] as const;

export type StorefrontSection = (typeof STOREFRONT_SECTIONS)[number];

export type StorefrontDraft = {
  storefront_layout: StorefrontLayout;
  concept_name: string;
  concept_summary: string;
  hero_title: string;
  hero_text: string;
  about_text: string;
  announcement: string;
  theme_primary: string;
  theme_accent: string;
  design_direction: "warm" | "modern" | "premium" | "bold" | "handcrafted";
  section_order: StorefrontSection[];
};

export type StoreOnboardingResult = {
  slug: string;
  publicUrl: string;
  heroTitle: string;
  designDirection: string;
};

export async function searchStorefrontPhotos(input: {
  businessType: string;
  offer: string;
}): Promise<
  | { ok: true; images: CommonsImageSuggestion[] }
  | { ok: false; error: string }
> {
  await requireAdmin();
  if (
    !input ||
    !["food", "retail", "beauty", "services", "other"].includes(input.businessType) ||
    typeof input.offer !== "string" ||
    !input.offer.trim() ||
    input.offer.length > 200
  ) {
    return { ok: false, error: "Add a short description of what your business offers." };
  }

  try {
    return {
      ok: true,
      images: await searchCommonsImages(input.businessType, input.offer.trim()),
    };
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof Error
          ? error.message
          : "Could not search Wikimedia Commons for storefront photos.",
    };
  }
}

type StorefrontBriefInput = {
  address: string;
  businessType: string;
  customers: string;
  offer: string;
  differentiator: string;
};

type BrandPalette = { primary: string; accent: string };

type StorefrontDesignerInput = StorefrontBriefInput & {
  photoPalettes: BrandPalette[];
  brandPalette: BrandPalette | null;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readText(value: unknown, label: string, maximum: number, required = true): string {
  if (typeof value !== "string") throw new Error(`The storefront draft is missing ${label}.`);
  const text = value.trim();
  if (required && !text) throw new Error(`The storefront draft is missing ${label}.`);
  if (text.length > maximum) throw new Error(`The storefront draft ${label} is too long.`);
  return text;
}

function parseStorefrontDraft(content: string): StorefrontDraft {
  const payload = parseJsonObject<unknown>(content);
  if (!isRecord(payload)) throw new Error("Groq returned an invalid storefront draft.");

  const layout = payload.storefront_layout;
  if (typeof layout !== "string" || !STOREFRONT_LAYOUTS.includes(layout as StorefrontLayout)) {
    throw new Error("The storefront option has an unsupported layout. Generate the options again.");
  }
  const directions = ["warm", "modern", "premium", "bold", "handcrafted"] as const;
  if (!directions.includes(payload.design_direction as (typeof directions)[number])) {
    throw new Error("The storefront draft has an unsupported design direction. Generate it again.");
  }
  if (!Array.isArray(payload.section_order)) {
    throw new Error("The storefront draft is missing its page sections. Generate it again.");
  }

  const sectionOrder = payload.section_order.filter(
    (section): section is StorefrontSection =>
      typeof section === "string" &&
      STOREFRONT_SECTIONS.includes(section as StorefrontSection)
  );
  if (
    sectionOrder.length !== STOREFRONT_SECTIONS.length ||
    new Set(sectionOrder).size !== STOREFRONT_SECTIONS.length
  ) {
    throw new Error("The storefront draft has an invalid section order. Generate it again.");
  }

  const primary = readText(payload.theme_primary, "primary brand color", 7);
  const accent = readText(payload.theme_accent, "accent brand color", 7);
  if (!/^#[\da-f]{6}$/i.test(primary) || !/^#[\da-f]{6}$/i.test(accent)) {
    throw new Error("The storefront draft returned an invalid brand color. Generate it again.");
  }

  return {
    storefront_layout: layout as StorefrontLayout,
    concept_name: readText(payload.concept_name, "design name", 48),
    concept_summary: readText(payload.concept_summary, "design description", 140),
    hero_title: readText(payload.hero_title, "homepage heading", 70),
    hero_text: readText(payload.hero_text, "homepage introduction", 240),
    about_text: readText(payload.about_text, "about section", 700),
    announcement: readText(payload.announcement, "announcement", 140, false),
    theme_primary: primary.toLowerCase(),
    theme_accent: accent.toLowerCase(),
    design_direction: payload.design_direction as StorefrontDraft["design_direction"],
    section_order: sectionOrder,
  };
}

function parseStorefrontOptions(content: string): StorefrontDraft[] {
  const payload = parseJsonObject<unknown>(content);
  if (!isRecord(payload) || !Array.isArray(payload.design_options) || payload.design_options.length !== 3) {
    throw new Error("The AI designer must return three distinct storefront options. Generate them again.");
  }

  const options = payload.design_options.map((option) =>
    parseStorefrontDraft(JSON.stringify(option))
  );
  if (new Set(options.map((option) => option.storefront_layout)).size !== STOREFRONT_LAYOUTS.length) {
    throw new Error("The AI designer returned duplicate layouts. Generate the options again.");
  }
  return options;
}

function validateBriefInput(input: StorefrontBriefInput): StorefrontBriefInput {
  const businessTypes = ["food", "retail", "beauty", "services", "other"];
  if (!businessTypes.includes(input.businessType)) {
    throw new Error("Choose a valid business type.");
  }
  return {
    address: input.address.trim().slice(0, 300),
    businessType: input.businessType,
    customers: input.customers.trim().slice(0, 200),
    offer: input.offer.trim().slice(0, 200),
    differentiator: input.differentiator.trim().slice(0, 200),
  };
}

function validateDesignerInput(input: StorefrontDesignerInput): StorefrontDesignerInput {
  const answers = validateBriefInput(input);
  if (!Array.isArray(input.photoPalettes) || input.photoPalettes.length > 6) {
    throw new Error("Choose up to six storefront photos.");
  }
  const brandPalette = input.brandPalette;
  const isValidPalette = (palette: BrandPalette) =>
    /^#[\da-f]{6}$/i.test(palette.primary) && /^#[\da-f]{6}$/i.test(palette.accent);
  if (brandPalette !== null && (!brandPalette || !isValidPalette(brandPalette))) {
    throw new Error("The logo palette is invalid. Try uploading the logo again.");
  }
  if (input.photoPalettes.some((palette) => !palette || !isValidPalette(palette))) {
    throw new Error("A photo palette is invalid. Try uploading the photos again.");
  }

  return {
    ...answers,
    photoPalettes: input.photoPalettes.map((palette) => ({
      primary: palette.primary.toLowerCase(),
      accent: palette.accent.toLowerCase(),
    })),
    brandPalette: brandPalette
      ? {
          primary: brandPalette.primary.toLowerCase(),
          accent: brandPalette.accent.toLowerCase(),
        }
      : null,
  };
}

export async function generateStorefrontOptions(
  input: StorefrontDesignerInput
): Promise<{ ok: true; options: StorefrontDraft[] } | { ok: false; error: string }> {
  const user = await requireAdmin();
  if (!process.env.GROQ_API_KEY?.trim()) {
    return {
      ok: false,
      error:
        "AI storefront generation is not configured yet. Ask the site administrator to add GROQ_API_KEY to the Vercel Production environment.",
    };
  }

  try {
    const answers = validateDesignerInput(input);
    if (!answers.offer || !answers.customers) {
      return { ok: false, error: "Add what you sell and who you serve before building a draft." };
    }

    const store = await getDb()
      .prepare("SELECT name FROM stores WHERE owner_id = ?")
      .get(user.id) as { name: string } | undefined;
    if (!store) return { ok: false, error: "Your store setup could not be found. Sign in again and retry." };

    const content = await chatWithGroq([
      {
        role: "system",
        content:
          "You are an expert storefront art director and careful copywriter for independent African businesses. " +
          "Use only facts supplied by the owner. Never invent products, prices, discounts, service areas, opening hours, reviews, credentials, delivery, or payment capabilities. " +
          "Write natural, specific language without hype, generic AI phrasing, or unsupported promises. " +
          "Create exactly three noticeably different storefront concepts, one each for the editorial, gallery, and market layouts. The layout field selects a real template; never return markup or code. " +
          "Return strict JSON with a design_options array. Every option must include storefront_layout, concept_name, concept_summary, hero_title, hero_text, about_text, announcement, theme_primary, theme_accent, design_direction, and section_order. " +
          "Use each storefront_layout exactly once: editorial, gallery, market. Give each concept its own visual composition and palette, guided by the supplied logo and photo palettes when available. " +
          "design_direction must be warm, modern, premium, bold, or handcrafted. theme_primary and theme_accent must be usable six-digit hex colors with readable contrast. " +
          "section_order must contain each of featured_products, about, and contact exactly once. " +
          "Keep concept_name under 48 characters, concept_summary under 140, hero_title under 70, hero_text under 240, about_text under 700, and announcement under 140 characters. " +
          "An empty announcement is valid when the owner supplied no specific announcement.",
      },
      {
        role: "user",
        content: JSON.stringify({
          business_name: store.name,
          business_type: answers.businessType,
          target_customers: answers.customers,
          products_or_services: answers.offer,
          differentiator: answers.differentiator,
          location: answers.address,
          logo_palette: answers.brandPalette,
          photo_palettes: answers.photoPalettes,
        }),
      },
    ], 0.55);

    return { ok: true, options: parseStorefrontOptions(content) };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Could not generate storefront design options.",
    };
  }
}

export async function completeStoreOnboarding(input: {
  businessName: string;
  slug: string;
  phone: string;
  email: string;
  address: string;
  businessType: string;
  customers: string;
  offer: string;
  differentiator: string;
  draft: StorefrontDraft;
  logoFile: File | null;
  galleryFiles: File[];
  commonsImageIds: number[];
}): Promise<{ ok: true; store: StoreOnboardingResult } | { ok: false; error: string }> {
  const user = await requireAdmin();

  try {
    const answers = validateBriefInput(input);
    const draft = parseStorefrontDraft(JSON.stringify(input.draft));
    const store = await getDb()
      .prepare("SELECT slug, name FROM stores WHERE owner_id = ?")
      .get(user.id) as { slug: string; name: string } | undefined;
    if (!store || store.slug !== input.slug || store.name !== input.businessName) {
      return { ok: false, error: "Your store details changed. Refresh the page and try again." };
    }
    const publicUrl = getStorefrontUrl(store.slug);
    if (
      !Array.isArray(input.galleryFiles) ||
      !Array.isArray(input.commonsImageIds) ||
      input.galleryFiles.length + input.commonsImageIds.length > 6 ||
      input.commonsImageIds.some(
        (pageId) => !Number.isSafeInteger(pageId) || pageId <= 0
      )
    ) {
      return { ok: false, error: "Upload no more than six storefront photos." };
    }

    const commonsImages = await getCommonsImagesByIds(input.commonsImageIds);
    if (commonsImages.length !== new Set(input.commonsImageIds).size) {
      throw new Error("One of the selected stock photos is no longer available. Search again.");
    }
    const commonsImagesById = new Map(
      commonsImages.map((image) => [image.pageId, image])
    );

    let logoPath = "";
    if (input.logoFile) {
      const logoUpload = await saveImageUpload(input.logoFile);
      if (!logoUpload.ok) throw new Error(logoUpload.error);
      logoPath = logoUpload.path;
    }

    const galleryPaths: string[] = [];
    for (const file of input.galleryFiles) {
      const upload = await saveImageUpload(file);
      if (!upload.ok) throw new Error(upload.error);
      galleryPaths.push(upload.path);
    }

    const galleryItems = [
      ...galleryPaths,
      ...input.commonsImageIds.map((pageId) => {
        const image = commonsImagesById.get(pageId);
        if (!image) throw new Error("A selected stock photo could not be verified.");
        return {
          src: image.thumbnailUrl,
          alt: image.alt,
          attribution: image.creator,
          sourceUrl: image.sourceUrl,
          license: image.license,
          licenseUrl: image.licenseUrl,
        };
      }),
    ];

    await getDb().transaction(async (tx) => {
      await tx.prepare(`UPDATE stores SET
        business_type = ?, tagline = ?, hero_title = ?, hero_text = ?, about_text = ?,
        announcement = ?, phone = ?, email = ?, address = ?, logo_image = ?, gallery_images = ?,
        theme_primary = ?, theme_accent = ?, section_order = ?, storefront_layout = ?,
        onboarding_complete = 1, updated_at = ? WHERE owner_id = ?`).run(
        answers.businessType,
        answers.differentiator,
        draft.hero_title,
        draft.hero_text,
        draft.about_text,
        draft.announcement,
        input.phone.trim().slice(0, 40),
        input.email.trim().slice(0, 254),
        answers.address,
        logoPath,
        JSON.stringify(galleryItems),
        draft.theme_primary,
        draft.theme_accent,
        JSON.stringify(draft.section_order),
        draft.storefront_layout,
        new Date().toISOString(),
        user.id
      );
      await tx.prepare("UPDATE admin_users SET onboarding_complete = 1 WHERE id = ?").run(user.id);
    });

    revalidatePath("/admin", "layout");
    revalidatePath(`/stores/${store.slug}`, "layout");

    return {
      ok: true,
      store: {
        slug: store.slug,
        publicUrl,
        heroTitle: draft.hero_title,
        designDirection: draft.design_direction,
      },
    };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Could not publish the storefront." };
  }
}
