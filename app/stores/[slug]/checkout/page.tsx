import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CheckoutForm } from "@/components/store/checkout-form";
import { getCart } from "@/lib/cart";
import { getDb } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { getStoreThemeStyle } from "@/lib/theme";
import { getStorefrontLayout } from "@/lib/storefront-design";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const store = await getDb().prepare("SELECT name FROM stores WHERE slug = ?").get(slug) as { name: string } | undefined;
  return { title: { absolute: store ? `${store.name} - Checkout` : "Checkout not found" } };
}

export default async function TenantCheckoutPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const db = getDb();
  const store = await db.prepare("SELECT * FROM stores WHERE slug = ? AND onboarding_complete = 1").get(slug) as
    | Record<string, unknown>
    | undefined;
  if (!store) redirect("/not-found");

  const cart = await getCart();
  const tenantLines = cart.lines.filter((line) => Number((line.product as unknown as Record<string, unknown>).owner_id) === Number(store.owner_id));
  if (tenantLines.length === 0) redirect(`/stores/${slug}/cart`);

  const subtotal = tenantLines.reduce((total, line) => total + line.line_total_cents, 0);
  const theme = getStoreThemeStyle(
    String(store.theme_primary || "#315c48"),
    String(store.theme_accent || "#ef7358"),
    String(store.business_type || "other")
  );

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
          <Link href={`/stores/${slug}/cart`} className="tenant-store-bag">Bag</Link>
        </div>
      </header>

      <section className="tenant-cart-layout">
        <div>
          <p className="tenant-store-eyebrow">Purchase request</p>
          <h1>Checkout</h1>
          <p className="muted">The owner reviews this request and sends an approved invoice before payment.</p>
          <CheckoutForm storeSlug={slug} />
          <Link className="tenant-store-secondary" href={`/stores/${slug}/cart`} style={{ marginTop: 16 }}>Back to bag</Link>
        </div>
        <aside className="tenant-cart-summary">
          <h2>Order summary</h2>
          {tenantLines.map((line) => (
            <div key={line.product.id}><span>{line.product.name} × {line.quantity}</span><strong>{formatMoney(line.line_total_cents, String(store.currency || "GHS"))}</strong></div>
          ))}
          <div><span>Subtotal</span><strong>{formatMoney(subtotal, String(store.currency || "GHS"))}</strong></div>
          <p className="muted small">No payment is taken at this stage.</p>
        </aside>
      </section>

      <footer className="tenant-store-footer">
        <strong>{String(store.name)}</strong>
        <span>{String(store.address || "Local business")}</span>
      </footer>
    </main>
  );
}
