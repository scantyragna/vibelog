import {
  RESERVED_STOREFRONT_SUBDOMAINS,
  STOREFRONT_SLUG_PATTERN,
} from "@/lib/storefront-domain";

export function getPublicBaseUrl(): string {
  const configured = process.env.PUBLIC_BASE_URL || process.env.RENDER_EXTERNAL_URL;
  const value =
    configured || (process.env.NODE_ENV === "production" ? "" : "http://localhost:3000");
  if (!value) {
    throw new Error("Set PUBLIC_BASE_URL before publishing a production storefront.");
  }

  const url = new URL(value);
  if (process.env.NODE_ENV === "production" && url.protocol !== "https:") {
    throw new Error("PUBLIC_BASE_URL must use HTTPS in production.");
  }
  return url.origin;
}

export function getStorefrontUrl(slug: string): string {
  if (!STOREFRONT_SLUG_PATTERN.test(slug) || RESERVED_STOREFRONT_SUBDOMAINS.has(slug)) {
    throw new Error("The storefront address contains an invalid store name.");
  }

  const rootDomain = process.env.STOREFRONT_ROOT_DOMAIN?.trim().toLowerCase().replace(/\.$/, "");
  if (!rootDomain) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("Set STOREFRONT_ROOT_DOMAIN before publishing a production storefront.");
    }
    return `${getPublicBaseUrl()}/stores/${slug}`;
  }
  if (
    rootDomain.length > 253 ||
    !rootDomain.split(".").every((label) =>
      /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label)
    )
  ) {
    throw new Error("STOREFRONT_ROOT_DOMAIN must be a hostname without a scheme or path.");
  }

  const url = new URL(getPublicBaseUrl());
  url.hostname = `${slug}.${rootDomain}`;
  return url.origin;
}
