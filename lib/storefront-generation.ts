import {
  STOREFRONT_LAYOUTS,
  STOREFRONT_LAYOUT_LABELS,
  type StorefrontLayout,
} from "./storefront-design";

export type StorefrontSection =
  | "featured_products"
  | "about"
  | "contact";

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

type StorefrontCopyInput = {
  businessName: string;
  offer: string;
  customers: string;
  differentiator: string;
};

const DIRECTIONS = ["warm", "modern", "premium", "bold", "handcrafted"] as const;
const SECTION_ORDER: StorefrontSection[] = [
  "featured_products",
  "about",
  "contact",
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function buildStorefrontOptions(
  payload: unknown,
  copy: StorefrontCopyInput
): StorefrontDraft[] {
  if (
    !isRecord(payload) ||
    !Array.isArray(payload.design_options) ||
    payload.design_options.length !== STOREFRONT_LAYOUTS.length
  ) {
    throw new Error("The AI designer did not return three design palettes. Try again.");
  }

  const offer = copy.offer.trim().slice(0, 200);
  const customers = copy.customers.trim().slice(0, 200);
  const differentiator = copy.differentiator.trim().slice(0, 200);
  const businessName = copy.businessName.trim().slice(0, 70) || "Your store";

  const options = payload.design_options.map((option): StorefrontDraft => {
    if (!isRecord(option)) {
      throw new Error("The AI designer returned an invalid design palette. Try again.");
    }

    const layout = option.storefront_layout;
    if (
      typeof layout !== "string" ||
      !STOREFRONT_LAYOUTS.includes(layout as StorefrontLayout)
    ) {
      throw new Error("The AI designer returned an unsupported layout. Try again.");
    }
    const direction = option.design_direction;
    if (
      typeof direction !== "string" ||
      !DIRECTIONS.includes(direction as (typeof DIRECTIONS)[number])
    ) {
      throw new Error("The AI designer returned an unsupported visual direction. Try again.");
    }
    const primary = option.theme_primary;
    const accent = option.theme_accent;
    if (
      typeof primary !== "string" ||
      !/^#[\da-f]{6}$/i.test(primary) ||
      typeof accent !== "string" ||
      !/^#[\da-f]{6}$/i.test(accent)
    ) {
      throw new Error("The AI designer returned invalid brand colors. Try again.");
    }

    const storefrontLayout = layout as StorefrontLayout;
    const designDirection = direction as StorefrontDraft["design_direction"];
    return {
      storefront_layout: storefrontLayout,
      concept_name: STOREFRONT_LAYOUT_LABELS[storefrontLayout],
      concept_summary: `${STOREFRONT_LAYOUT_LABELS[storefrontLayout]} layout with ${designDirection} visual styling.`,
      hero_title: businessName,
      hero_text: `Explore ${offer}.`,
      about_text: differentiator || `Created for ${customers}.`,
      announcement: "",
      theme_primary: primary.toLowerCase(),
      theme_accent: accent.toLowerCase(),
      design_direction: designDirection,
      section_order: [...SECTION_ORDER],
    };
  });

  if (
    new Set(options.map((option) => option.storefront_layout)).size !==
    STOREFRONT_LAYOUTS.length
  ) {
    throw new Error("The AI designer returned duplicate layouts. Try again.");
  }

  return options;
}
