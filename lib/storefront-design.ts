export const STOREFRONT_LAYOUTS = ["editorial", "gallery", "market"] as const;

export type StorefrontLayout = (typeof STOREFRONT_LAYOUTS)[number];

export const STOREFRONT_LAYOUT_LABELS: Record<StorefrontLayout, string> = {
  editorial: "The Editorial",
  gallery: "The Gallery",
  market: "The Market",
};

export function getStorefrontLayout(value: unknown): StorefrontLayout {
  return typeof value === "string" &&
    STOREFRONT_LAYOUTS.includes(value as StorefrontLayout)
    ? (value as StorefrontLayout)
    : "editorial";
}
