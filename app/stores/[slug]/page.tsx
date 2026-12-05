import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getDb } from "@/lib/db";
import { getStoreThemeStyle } from "@/lib/theme";
import { formatMoney } from "@/lib/money";
import { getStorefrontLayout } from "@/lib/storefront-design";

type StorefrontGalleryImage = {
  src: string;
  alt: string;
  attribution?: string;
  sourceUrl?: string;
  license?: string;
  licenseUrl?: string;
};

function safeExternalUrl(value: unknown, allowedHosts: string[]): string | undefined {
  if (typeof value !== "string") return undefined;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && allowedHosts.includes(url.hostname)
      ? url.toString()
      : undefined;
  } catch {
    return undefined;
  }
}

function parseGallery(value: unknown): StorefrontGalleryImage[] {
  try {
    const parsed: unknown = JSON.parse(String(value || "[]"));
    if (!Array.isArray(parsed)) return [];
    return parsed.flatMap((item): StorefrontGalleryImage[] => {
      if (typeof item === "string" && item) {
        return [{ src: item, alt: "Storefront photo" }];
      }
      if (!item || typeof item !== "object") return [];
      const image = item as Record<string, unknown>;
      if (typeof image.src !== "string" || !image.src) return [];
      return [{
        src: image.src,
        alt: typeof image.alt === "string" ? image.alt : "Storefront photo",
        attribution:
          typeof image.attribution === "string" ? image.attribution : undefined,
        sourceUrl: safeExternalUrl(image.sourceUrl, ["commons.wikimedia.org"]),
        license: typeof image.license === "string" ? image.license : undefined,
        licenseUrl: safeExternalUrl(image.licenseUrl, [
          "creativecommons.org",
          "commons.wikimedia.org",
        ]),
      }];
    });
  } catch {
    return [];
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const store = await getDb().prepare("SELECT name, tagline FROM stores WHERE slug = ?").get(slug) as
    | { name: string; tagline: string }
    | undefined;
  return {
    title: { absolute: store ? `${store.name}${store.tagline ? ` - ${store.tagline}` : ""}` : "Store not found" },
  };
}

export default async function TenantStorePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const store = await getDb().prepare("SELECT * FROM stores WHERE slug = ? AND onboarding_complete = 1").get(slug) as
    | Record<string, unknown>
    | undefined;
  if (!store) notFound();
  const storefront = store;

  const theme = getStoreThemeStyle(
    String(store.theme_primary || "#315c48"),
    String(store.theme_accent || "#ef7358"),
    String(store.business_type || "other")
  );

  const ownerId = Number(store.owner_id);
  const products = await getDb().prepare(
    `SELECT p.*, c.name AS category_name
     FROM products p LEFT JOIN categories c ON c.id = p.category_id
     WHERE p.published = 1 AND p.owner_id = ? ORDER BY p.featured DESC, p.created_at DESC, p.id DESC`
  ).all(ownerId) as Array<Record<string, unknown>>;

  const gallery = parseGallery(store.gallery_images);
  let sectionOrder: string[] = ["featured_products", "about", "contact"];
  try {
    const savedOrder: unknown = JSON.parse(String(store.section_order || "[]"));
    if (
      Array.isArray(savedOrder) &&
      savedOrder.length === sectionOrder.length &&
      savedOrder.every((section) =>
        ["featured_products", "about", "contact"].includes(String(section))
      ) &&
      new Set(savedOrder).size === sectionOrder.length
    ) {
      sectionOrder = savedOrder as string[];
    }
  } catch {
    sectionOrder = ["featured_products", "about", "contact"];
  }

  function renderStoreSection(section: string) {
    if (section === "featured_products") {
      return (
        <section id="shop" className="tenant-store-section" key={section}>
          <p className="tenant-store-eyebrow">The catalogue</p>
          <h2>Explore the collection</h2>
          {products.length > 0 ? (
            <div className="tenant-product-grid">
              {products.map((product) => (
                <article className="tenant-product-card" key={String(product.id)}>
                  <Link href={`/stores/${slug}/product/${String(product.slug)}`}>
                    <img src={String(product.image || "/images/placeholder.svg")} alt="" />
                    <div className="tenant-product-body">
                      <p>{String(product.category_name || "Collection")}</p>
                      <h3>{String(product.name)}</h3>
                      <strong>{formatMoney(Number(product.price_cents), String(storefront.currency || "GHS"))}</strong>
                    </div>
                  </Link>
                </article>
              ))}
            </div>
          ) : gallery.length > 0 ? (
            <div className="tenant-store-gallery">
              {gallery.map((image, index) => (
                <figure key={`${image.src}-${index}`}>
                  <img src={image.src} alt={image.alt || `${storefront.name} showcase ${index + 1}`} />
                  {renderPhotoCredit(image)}
                </figure>
              ))}
            </div>
          ) : (
            <div className="tenant-store-empty">
              <p>The catalogue is taking shape.</p>
              <span>Contact the shop for current products and availability.</span>
            </div>
          )}
        </section>
      );
    }

    if (section === "about") {
      return (
        <section id="about" className="tenant-store-section tenant-store-about" key={section}>
          <p className="tenant-store-eyebrow">The story</p>
          <h2>Behind the business</h2>
          <p>{String(storefront.about_text || "")}</p>
        </section>
      );
    }

    if (section === "contact") {
      return (
        <section id="contact" className="tenant-store-section tenant-store-contact" key={section}>
          <p className="tenant-store-eyebrow">Get in touch</p>
          <h2>Let’s talk</h2>
          {storefront.phone ? <p>Phone: {String(storefront.phone)}</p> : null}
          {storefront.email ? <p>Email: {String(storefront.email)}</p> : null}
          {storefront.address ? <p>{String(storefront.address)}</p> : null}
        </section>
      );
    }

    return null;
  }

  function renderPhotoCredit(image: StorefrontGalleryImage) {
    if (!image.sourceUrl || !image.licenseUrl || !image.license) return null;
    return (
      <figcaption className="tenant-store-photo-credit">
        Photo by {image.attribution || "Wikimedia Commons contributor"} ·{" "}
        <a href={image.sourceUrl} target="_blank" rel="noopener noreferrer">Source</a>
        {" · "}
        <a href={image.licenseUrl} target="_blank" rel="noopener noreferrer">{image.license}</a>
      </figcaption>
    );
  }

  return (
    <main style={theme} className="tenant-store-page" data-storefront-layout={getStorefrontLayout(store.storefront_layout)}>
      <header className="tenant-store-header">
        <Link href={`/stores/${slug}`} className="tenant-store-brand">
          {store.logo_image ? <img src={String(store.logo_image)} alt="" /> : null}
          <span>{String(store.name)}</span>
        </Link>
        <nav aria-label="Store navigation">
          <Link href={`/stores/${slug}/shop`}>Shop</Link>
          <a href="#about">About</a>
          <a href="#contact">Contact</a>
        </nav>
        <div className="tenant-store-header-actions">
          <Link href={`/stores/${slug}/shop`} className="tenant-store-bag">Shop bag</Link>
        </div>
      </header>

      <section className="tenant-store-hero">
        <div>
          <p className="tenant-store-eyebrow">{String(store.brand_tag || store.business_type || store.name)}</p>
          <h1>{String(store.hero_title || store.name)}</h1>
          <p>{String(store.hero_text || store.tagline || "")}</p>
          <div className="tenant-store-actions">
            <Link className="tenant-store-primary" href={`/stores/${slug}/shop`}>Browse the catalogue</Link>
            <a className="tenant-store-secondary" href="#contact">Contact the shop</a>
          </div>
        </div>
        <div className="tenant-store-visual" aria-label={`${store.name} visual preview`}>
          {gallery[0] ? (
            <figure>
              <img src={gallery[0].src} alt={gallery[0].alt || `${store.name} storefront`} />
              {renderPhotoCredit(gallery[0])}
            </figure>
          ) : store.logo_image ? (
            <img src={String(store.logo_image)} alt={`${store.name} logo`} />
          ) : (
            <span className="tenant-store-visual-copy">Photos coming soon</span>
          )}
        </div>
      </section>

      {store.announcement ? (
        <div className="tenant-store-announcement">{String(store.announcement)}</div>
      ) : null}

      {gallery.length > 1 ? (
        <div className="tenant-store-photo-strip" aria-label={`${String(store.name)} photo gallery`}>
          {gallery.slice(1).map((image, index) => (
            <figure key={`${image.src}-${index}`}>
              <img src={image.src} alt={image.alt || `${String(store.name)} photo ${index + 2}`} />
              {renderPhotoCredit(image)}
            </figure>
          ))}
        </div>
      ) : null}

      {sectionOrder.map(renderStoreSection)}

      <footer className="tenant-store-footer">
        <strong>{String(store.name)}</strong>
        {store.address ? <span>{String(store.address)}</span> : null}
      </footer>
    </main>
  );
}
