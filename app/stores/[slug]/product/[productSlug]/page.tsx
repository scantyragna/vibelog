import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { addToCartAction } from "@/app/actions/cart";
import { SubmitButton } from "@/components/submit-button";
import { getDb } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { getStoreThemeStyle } from "@/lib/theme";
import { getStorefrontLayout } from "@/lib/storefront-design";

export async function generateMetadata({ params }: { params: Promise<{ slug: string; productSlug: string }> }): Promise<Metadata> {
  const { slug, productSlug } = await params;
  const store = await getDb().prepare("SELECT owner_id, name FROM stores WHERE slug = ?").get(slug) as
    | { owner_id: number; name: string }
    | undefined;
  const product = store
    ? await getDb().prepare("SELECT name, description FROM products WHERE owner_id = ? AND slug = ? AND published = 1").get(store.owner_id, productSlug) as
      | { name: string; description: string }
      | undefined
    : undefined;
  return {
    title: { absolute: product ? `${product.name} - ${store?.name || "Store"}` : "Product not found" },
    description: product?.description.slice(0, 160),
  };
}

export default async function TenantProductPage({ params }: { params: Promise<{ slug: string; productSlug: string }> }) {
  const { slug, productSlug } = await params;
  const db = getDb();
  const store = await db.prepare("SELECT * FROM stores WHERE slug = ? AND onboarding_complete = 1").get(slug) as
    | Record<string, unknown>
    | undefined;
  if (!store) notFound();

  const product = await db.prepare("SELECT p.*, c.name AS category_name FROM products p LEFT JOIN categories c ON c.id = p.category_id WHERE p.owner_id = ? AND p.slug = ? AND p.published = 1")
    .get(Number(store.owner_id), productSlug) as Record<string, unknown> | undefined;
  if (!product) notFound();

  const theme = getStoreThemeStyle(
    String(store.theme_primary || "#315c48"),
    String(store.theme_accent || "#ef7358"),
    String(store.business_type || "other")
  );
  const stock = Number(product.stock || 0);
  const soldOut = stock <= 0;
  const maxQuantity = Math.min(Math.max(stock, 1), 25);

  return (
    <main style={theme} className="tenant-store-page tenant-product-page" data-storefront-layout={getStorefrontLayout(store.storefront_layout)}>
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

      <section className="tenant-product-detail">
        <div className="tenant-product-detail-media">
          <img src={String(product.image || "/images/placeholder.svg")} alt={String(product.name)} />
        </div>
        <div className="tenant-product-detail-info">
          <p className="tenant-store-eyebrow">{String(product.category_name || "Collection")}</p>
          <h1>{String(product.name)}</h1>
          <strong className="tenant-product-detail-price">{formatMoney(Number(product.price_cents), String(store.currency || "GHS"))}</strong>
          {product.unit_label ? <p className="muted small">{String(product.unit_label)}</p> : null}
          <p>{String(product.description || "Contact the owner for more details.")}</p>

          {soldOut ? (
            <button className="tenant-store-secondary" type="button" disabled>Currently unavailable</button>
          ) : (
            <form action={addToCartAction} className="tenant-add-form">
              <input type="hidden" name="product_id" value={String(product.id)} />
              <input type="hidden" name="redirect_to" value={`/stores/${slug}/product/${productSlug}?added=1`} />
              <label className="label" htmlFor="tenant-product-quantity">Quantity</label>
              <select id="tenant-product-quantity" name="quantity" className="select" defaultValue="1">
                {Array.from({ length: maxQuantity }, (_, index) => index + 1).map((quantity) => (
                  <option key={quantity} value={quantity}>{quantity}</option>
                ))}
              </select>
              <SubmitButton className="tenant-store-primary" pendingText="Adding...">Add to bag</SubmitButton>
            </form>
          )}

          <Link className="tenant-store-secondary" href={`/stores/${slug}/shop`}>Back to shop</Link>
        </div>
      </section>

      <footer className="tenant-store-footer">
        <strong>{String(store.name)}</strong>
        <span>{String(store.address || "Local business")}</span>
      </footer>
    </main>
  );
}
