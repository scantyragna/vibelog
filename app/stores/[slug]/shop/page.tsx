import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getDb } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { getStoreThemeStyle } from "@/lib/theme";
import { getStorefrontLayout } from "@/lib/storefront-design";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const store = await getDb().prepare("SELECT name FROM stores WHERE slug = ? AND onboarding_complete = 1").get(slug) as
    | { name: string }
    | undefined;
  return { title: { absolute: store ? `${store.name} - Shop` : "Shop not found" } };
}

export default async function TenantShopPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { slug } = await params;
  const queryParams = await searchParams;
  const search = Array.isArray(queryParams.q) ? queryParams.q[0] : queryParams.q;
  const db = getDb();
  const store = await db.prepare("SELECT * FROM stores WHERE slug = ? AND onboarding_complete = 1").get(slug) as
    | Record<string, unknown>
    | undefined;
  if (!store) notFound();

  const ownerId = Number(store.owner_id);
  const categories = await db.prepare("SELECT id, name, slug FROM categories WHERE owner_id = ? OR owner_id IS NULL ORDER BY sort_order ASC, name ASC").all(ownerId) as Array<Record<string, unknown>>;
  const searchTerm = String(search || "").trim();
  const products = searchTerm
    ? await db.prepare(`SELECT p.*, c.name AS category_name
        FROM products p LEFT JOIN categories c ON c.id = p.category_id
        WHERE p.owner_id = ? AND p.published = 1
          AND (p.name LIKE ? OR p.description LIKE ? OR c.name LIKE ?)
        ORDER BY p.featured DESC, p.created_at DESC, p.id DESC`).all(ownerId, `%${searchTerm}%`, `%${searchTerm}%`, `%${searchTerm}%`) as Array<Record<string, unknown>>
    : await db.prepare(`SELECT p.*, c.name AS category_name
        FROM products p LEFT JOIN categories c ON c.id = p.category_id
        WHERE p.owner_id = ? AND p.published = 1
        ORDER BY p.featured DESC, p.created_at DESC, p.id DESC`).all(ownerId) as Array<Record<string, unknown>>;
  const theme = getStoreThemeStyle(
    String(store.theme_primary || "#315c48"),
    String(store.theme_accent || "#ef7358"),
    String(store.business_type || "other")
  );

  return (
    <main style={theme} className="tenant-store-page tenant-shop-page" data-storefront-layout={getStorefrontLayout(store.storefront_layout)}>
      <header className="tenant-store-header">
        <Link href={`/stores/${slug}`} className="tenant-store-brand">
          {store.logo_image ? <img src={String(store.logo_image)} alt="" /> : null}
          <span>{String(store.name)}</span>
        </Link>
        <nav aria-label="Store navigation">
          <Link href={`/stores/${slug}/shop`}>Shop</Link>
          <Link href={`/stores/${slug}#about`}>About</Link>
          <Link href={`/stores/${slug}#contact`}>Contact</Link>
        </nav>
        <div className="tenant-store-header-actions">
          <Link href={`/stores/${slug}/cart`} className="tenant-store-bag">Bag</Link>
        </div>
      </header>

      <div className="tenant-market-promo">
        <span>Best picks today</span>
        <strong>Local deals and fresh finds</strong>
        <span>Free updates from {String(store.name)}</span>
      </div>

      <section className="tenant-store-section tenant-shop-head">
        <p className="tenant-store-eyebrow">Shop {String(store.name)}</p>
        <h1>Browse our collection</h1>
        <p>Choose an item to view details, available quantity and the purchase enquiry.</p>
        <form className="tenant-market-search" action={`/stores/${slug}/shop`}>
          <input name="q" defaultValue={searchTerm} placeholder={`Search ${String(store.name)}`} aria-label="Search products" />
          <button type="submit">Search</button>
        </form>
        {categories.length > 0 ? (
          <div className="tenant-market-categories" aria-label="Product categories">
            <Link href={`/stores/${slug}/shop`} className={!searchTerm ? "is-active" : ""}>All</Link>
            {categories.map((category) => (
              <Link key={String(category.id)} href={`/stores/${slug}/shop?q=${encodeURIComponent(String(category.name))}`}>{String(category.name)}</Link>
            ))}
          </div>
        ) : null}
      </section>

      <section className="tenant-store-section tenant-shop-grid-section">
        {products.length === 0 ? (
          <div className="tenant-shop-empty">
            <h2>{searchTerm ? `No matches for “${searchTerm}”` : "Our collection is being prepared."}</h2>
            <p>Check back soon or contact the owner for current products and availability.</p>
            <Link className="tenant-store-secondary" href={`/stores/${slug}#contact`}>Contact {String(store.name)}</Link>
          </div>
        ) : (
          <div className="tenant-product-grid tenant-product-grid-shop">
            {products.map((product) => (
              <article className="tenant-product-card" key={String(product.id)}>
                <Link href={`/stores/${slug}/product/${String(product.slug)}`}>
                  <img src={String(product.image || "/images/placeholder.svg")} alt={String(product.name)} />
                  <div className="tenant-product-body">
                    <p>{String(product.category_name || "Collection")}</p>
                    <h3>{String(product.name)}</h3>
                    <strong>{formatMoney(Number(product.price_cents), String(store.currency || "GHS"))}</strong>
                  </div>
                </Link>
              </article>
            ))}
          </div>
        )}
      </section>

      <footer className="tenant-store-footer">
        <strong>{String(store.name)}</strong>
        <span>{String(store.address || "Local business")}</span>
      </footer>
    </main>
  );
}
