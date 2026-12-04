import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCart } from "@/lib/cart";
import { getDb } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { getStoreThemeStyle } from "@/lib/theme";
import { getStorefrontLayout } from "@/lib/storefront-design";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const store = await getDb().prepare("SELECT name FROM stores WHERE slug = ?").get(slug) as { name: string } | undefined;
  return { title: { absolute: store ? `${store.name} - Bag` : "Bag not found" } };
}

export default async function TenantCartPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const db = getDb();
  const store = await db.prepare("SELECT * FROM stores WHERE slug = ? AND onboarding_complete = 1").get(slug) as
    | Record<string, unknown>
    | undefined;
  if (!store) notFound();

  const cart = await getCart();
  const theme = getStoreThemeStyle(
    String(store.theme_primary || "#315c48"),
    String(store.theme_accent || "#ef7358"),
    String(store.business_type || "other")
  );
  const tenantLines = cart.lines.filter((line) => Number((line.product as unknown as Record<string, unknown>).owner_id) === Number(store.owner_id));
  const subtotal = tenantLines.reduce((total, line) => total + line.line_total_cents, 0);
  const itemCount = tenantLines.reduce((total, line) => total + line.quantity, 0);

  return (
    <main style={theme} className="tenant-store-page tenant-cart-page" data-storefront-layout={getStorefrontLayout(store.storefront_layout)}>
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
          <Link href={`/stores/${slug}/cart`} className="tenant-store-bag">Bag {itemCount}</Link>
        </div>
      </header>

      <section className="tenant-cart-layout">
        <div>
          <p className="tenant-store-eyebrow">Your selection</p>
          <h1>Your bag</h1>
          {tenantLines.length === 0 ? (
            <div className="tenant-shop-empty">
              <h2>Your bag is empty.</h2>
              <p>Add an item from {String(store.name)} to continue.</p>
              <Link className="tenant-store-primary" href={`/stores/${slug}/shop`}>Browse shop</Link>
            </div>
          ) : tenantLines.map((line) => (
            <article className="tenant-cart-line" key={line.product.id}>
              <img src={line.product.image || "/images/placeholder.svg"} alt={line.product.name} />
              <div>
                <h2>{line.product.name}</h2>
                <p>{formatMoney(line.product.price_cents, String(store.currency || "GHS"))} · Qty {line.quantity}</p>
              </div>
              <strong>{formatMoney(line.line_total_cents, String(store.currency || "GHS"))}</strong>
            </article>
          ))}
          {tenantLines.length > 0 ? <Link className="tenant-store-secondary" href={`/stores/${slug}/shop`}>Continue shopping</Link> : null}
        </div>

        {tenantLines.length > 0 ? (
          <aside className="tenant-cart-summary">
            <h2>Order summary</h2>
            <div><span>Subtotal</span><strong>{formatMoney(subtotal, String(store.currency || "GHS"))}</strong></div>
            <p className="muted small">The owner confirms the purchase and sends an approved invoice before payment and fulfilment.</p>
            <Link className="tenant-store-primary" href={`/stores/${slug}/checkout`}>Continue to checkout</Link>
          </aside>
        ) : null}
      </section>

      <footer className="tenant-store-footer">
        <strong>{String(store.name)}</strong>
        <span>{String(store.address || "Local business")}</span>
      </footer>
    </main>
  );
}
