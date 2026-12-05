export type CommonsImageSuggestion = {
  pageId: number;
  title: string;
  thumbnailUrl: string;
  sourceUrl: string;
  alt: string;
  creator: string;
  license: string;
  licenseUrl: string;
};

type CommonsMetadata = {
  value?: string;
};

type CommonsPage = {
  pageid?: number;
  title?: string;
  imageinfo?: Array<{
    thumburl?: string;
    descriptionurl?: string;
    extmetadata?: Record<string, CommonsMetadata>;
  }>;
};

type CommonsResponse = {
  query?: {
    pages?: Record<string, CommonsPage>;
  };
};

const COMMONS_API = "https://commons.wikimedia.org/w/api.php";
const ALLOWED_LICENSES = new Map([
  ["cc by 4.0", "CC BY 4.0"],
  ["cc by-sa 4.0", "CC BY-SA 4.0"],
  ["cc by 3.0", "CC BY 3.0"],
  ["cc by-sa 3.0", "CC BY-SA 3.0"],
  ["cc by 2.5", "CC BY 2.5"],
  ["cc by-sa 2.5", "CC BY-SA 2.5"],
  ["cc by 2.0", "CC BY 2.0"],
  ["cc by-sa 2.0", "CC BY-SA 2.0"],
  ["cc0", "CC0"],
  ["cc0 1.0", "CC0 1.0"],
  ["public domain", "Public domain"],
]);

const STOP_WORDS = new Set([
  "about",
  "and",
  "are",
  "for",
  "from",
  "have",
  "into",
  "mainly",
  "people",
  "that",
  "the",
  "their",
  "this",
  "what",
  "with",
  "your",
]);

function metadataText(value: string | undefined): string {
  return (value || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&#x([0-9a-f]+);/gi, (_match, code: string) =>
      decodeCodePoint(Number.parseInt(code, 16))
    )
    .replace(/&#(\d+);/g, (_match, code: string) =>
      decodeCodePoint(Number.parseInt(code, 10))
    )
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function decodeCodePoint(value: number): string {
  return Number.isInteger(value) && value >= 0 && value <= 0x10ffff
    ? String.fromCodePoint(value)
    : " ";
}

function safeHttpsUrl(value: string | undefined, hosts: string[]): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || !hosts.includes(url.hostname)) return null;
    return url.toString();
  } catch {
    return null;
  }
}

function toSuggestion(page: CommonsPage): CommonsImageSuggestion | null {
  const image = page.imageinfo?.[0];
  if (!image || typeof page.pageid !== "number") return null;

  const metadata = image.extmetadata || {};
  const rawLicense = metadataText(metadata.LicenseShortName?.value).toLowerCase();
  const license =
    ALLOWED_LICENSES.get(rawLicense) ||
    (rawLicense.startsWith("public domain ") ? "Public domain" : undefined);
  const thumbnailUrl = safeHttpsUrl(image.thumburl, [
    "thumb.wikimedia.org",
    "upload.wikimedia.org",
  ]);
  const sourceUrl = safeHttpsUrl(image.descriptionurl, ["commons.wikimedia.org"]);
  const licenseUrl = safeHttpsUrl(metadata.LicenseUrl?.value, [
    "creativecommons.org",
    "commons.wikimedia.org",
  ]);
  if (!license || !thumbnailUrl || !sourceUrl || !licenseUrl) return null;

  const title = metadataText(page.title);
  const alt =
    metadataText(metadata.ImageDescription?.value) ||
    metadataText(metadata.ObjectName?.value) ||
    title.replace(/^File:/, "");

  return {
    pageId: page.pageid,
    title,
    thumbnailUrl,
    sourceUrl,
    alt: alt.slice(0, 240),
    creator: metadataText(metadata.Artist?.value) || "Creator not listed",
    license,
    licenseUrl,
  };
}

async function requestCommons(params: URLSearchParams): Promise<CommonsResponse> {
  const url = new URL(COMMONS_API);
  params.set("format", "json");
  params.set("formatversion", "2");
  params.set("origin", "*");
  url.search = params.toString();

  const response = await fetch(url, {
    headers: {
      "Api-User-Agent": "Vibelogue/1.0 storefront image suggestions",
    },
    signal: AbortSignal.timeout(8000),
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error("Wikimedia Commons image search is temporarily unavailable.");
  }
  return (await response.json()) as CommonsResponse;
}

function searchTerms(businessType: string, offer: string): string {
  const terms = offer
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .filter((word) => word.length > 2 && !STOP_WORDS.has(word))
    .slice(0, 5);

  if (terms.length > 0) return terms.join(" ");

  const categoryTerms: Record<string, string> = {
    food: "food bakery restaurant",
    retail: "retail shop products",
    beauty: "beauty salon skincare",
    services: "business service studio",
    other: "small business shop",
  };
  return categoryTerms[businessType] || categoryTerms.other;
}

export async function searchCommonsImages(
  businessType: string,
  offer: string
): Promise<CommonsImageSuggestion[]> {
  const params = new URLSearchParams({
    action: "query",
    generator: "search",
    gsrsearch: `filetype:bitmap ${searchTerms(businessType, offer)}`,
    gsrnamespace: "6",
    gsrlimit: "24",
    prop: "imageinfo",
    iiprop: "url|extmetadata",
    iiurlwidth: "900",
  });
  const payload = await requestCommons(params);
  return Object.values(payload.query?.pages || {})
    .map(toSuggestion)
    .filter((image): image is CommonsImageSuggestion => image !== null)
    .slice(0, 6);
}

export async function getCommonsImagesByIds(
  pageIds: number[]
): Promise<CommonsImageSuggestion[]> {
  if (pageIds.length === 0) return [];

  const params = new URLSearchParams({
    action: "query",
    pageids: Array.from(new Set(pageIds)).join("|"),
    prop: "imageinfo",
    iiprop: "url|extmetadata",
    iiurlwidth: "900",
  });
  const payload = await requestCommons(params);
  return Object.values(payload.query?.pages || {})
    .map(toSuggestion)
    .filter((image): image is CommonsImageSuggestion => image !== null);
}
