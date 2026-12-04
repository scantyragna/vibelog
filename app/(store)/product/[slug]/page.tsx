import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { addToCartAction } from "@/app/actions/cart";
import { FlashMessage } from "@/components/flash-message";
import {
  ArrowRightIcon,
  AsterMark,
  MailIcon,
  PrinterIcon,
  TruckIcon,
} from "@/components/icons";
import { ProductCard } from "@/components/store/product-card";
import { SubmitButton } from "@/components/submit-button";
import { getDb, toPlainRow, toPlainRows } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { getSettings } from "@/lib/settings";
import type { ProductWithCategory } from "@/lib/types";
import { firstParam } from "@/lib/utils";

type ProductPageProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

async function getProduct(slug: string): Promise<ProductWithCategory | undefined> {
  return toPlainRow(
    await getDb().prepare(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       WHERE p.slug = ? AND p.published = 1`
    ).get(slug) as ProductWithCategory | undefined
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProduct(slug);

  if (!product) return { title: "Product not found" };

  return {
    title: product.name,
    description: product.description.slice(0, 160),
  };
}

export default async function ProductPage({
  params,
  searchParams,
}: ProductPageProps) {
  const { slug } = await params;
  const query = await searchParams;
  const product = await getProduct(slug);

  if (!product) notFound();

  const settings = await getSettings();
  const db = getDb();
  const added = firstParam(query.added);
  const error = firstParam(query.error);
  const soldOut = product.stock <= 0;
  const lowStock = !product.made_to_order && product.stock > 0 && product.stock <= 5;
  const onSale =
    product.compare_at_cents !== null &&
    product.compare_at_cents > product.price_cents;
  const discount = onSale
    ? Math.round((1 - product.price_cents / (product.compare_at_cents ?? 1)) * 100)
    : 0;

  const related = toPlainRows(
    await db.prepare(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       WHERE p.published = 1 AND p.id != ?
       ORDER BY
         CASE WHEN p.category_id = ? THEN 0 ELSE 1 END,
         p.featured DESC,
         p.created_at DESC
       LIMIT 3`
    ).all(product.id, product.category_id ?? -1) as unknown as ProductWithCategory[]
  );

  const maxQuantity = Math.min(Math.max(product.stock, 1), 25);
  const threshold = Number(settings.free_shipping_threshold_cents);
  const shippingNote =
    threshold > 0
      ? `Free delivery on orders over ${formatMoney(threshold, settings.currency)}. Orders below this are delivered for ${formatMoney(settings.shipping_fee_cents, settings.currency)}.`
      : `Delivery is ${formatMoney(settings.shipping_fee_cents, settings.currency)} on all orders.`;

  const stockMessage = soldOut
    ? "Currently unavailable - get in touch for the next run."
    : product.made_to_order
      ? `Made to order${product.turnaround ? ` · ${product.turnaround}` : ""}.`
      : lowStock
        ? `Only ${product.stock} left in this run.`
        : "In stock and ready to dispatch.";

  return (
    <>
      <div className="container">
        <nav className="breadcrumbs" aria-label="Breadcrumb">
          <Link href="/stores/ink-and-press">Home</Link>
          <span>/</span>
          <Link href="/stores/ink-and-press#shop">Shop</Link>
          {product.category_name ? (
            <>
              <span>/</span>
              <Link href={`/stores/ink-and-press#category-${product.category_slug}`}>
                {product.category_name}
              </Link>
            </>
          ) : null}
          <span>/</span>
          <span>{product.name}</span>
        </nav>

        {added ? (
          <FlashMessage
            className="store-flash"
            message="Added to your bag. We will confirm artwork before production."
          />
        ) : null}
        {error ? (
          <FlashMessage className="store-flash" message={error} tone="error" />
        ) : null}

        <div className="product-detail">
          <div className="product-gallery">
            <img
              src={product.image || "/images/placeholder.svg"}
              alt={product.name}
            />
            <div className="product-gallery-badges">
              {onSale ? <span className="badge badge-sale">Save {discount}%</span> : null}
              {soldOut ? <span className="badge badge-out">Unavailable</span> : null}
              {product.made_to_order && !soldOut ? (
                <span className="badge badge-moss">Made to order</span>
              ) : null}
              {lowStock ? (
                <span className="badge badge-low">Only {product.stock} left</span>
              ) : null}
            </div>
          </div>

          <div className="product-info">
            {product.category_name ? (
              <Link
                href={`/stores/ink-and-press#category-${product.category_slug}`}
                className="eyebrow"
              >
                {product.category_name}
              </Link>
            ) : null}
            <h1>{product.name}</h1>

            <div className="product-price">
              <span className="price">
                {formatMoney(product.price_cents, settings.currency)}
              </span>
              {onSale && product.compare_at_cents ? (
                <>
                  <span className="compare">
                    {formatMoney(product.compare_at_cents, settings.currency)}
                  </span>
                  <span className="save-note">Save {discount}%</span>
                </>
              ) : null}
            </div>
            {product.unit_label ? (
              <p className="product-unit">{product.unit_label}</p>
            ) : null}

            <p className="product-description">{product.description}</p>

            <div className="stock-line">
              <span
                className={`stock-dot ${soldOut ? "out" : lowStock ? "low" : ""}`}
              />
              {stockMessage}
            </div>

            {!soldOut ? (
              <form action={addToCartAction} className="add-form">
                <input type="hidden" name="product_id" value={product.id} />
                <input
                  type="hidden"
                  name="redirect_to"
                  value={`/product/${product.slug}`}
                />
                <div className="field">
                  <label className="label" htmlFor="quantity">
                    Qty
                  </label>
                  <select
                    id="quantity"
                    name="quantity"
                    className="select"
                    defaultValue="1"
                  >
                    {Array.from({ length: maxQuantity }, (_, index) => index + 1).map(
                      (quantity) => (
                        <option key={quantity} value={quantity}>
                          {quantity}
                        </option>
                      )
                    )}
                  </select>
                </div>
                <SubmitButton pendingText="Adding to bag...">
                  Add to bag
                </SubmitButton>
              </form>
            ) : (
              <div className="add-form">
                <button type="button" className="btn btn-primary" disabled>
                  Unavailable
                </button>
              </div>
            )}

            <Link
              href={`/contact?product=${encodeURIComponent(product.slug)}#quote`}
              className="product-quote-link"
            >
              <MailIcon />
              Ask a question or request a custom quote
            </Link>

            <div className="detail-list">
              <div className="detail-row">
                <span>SKU</span>
                <span>{product.sku || "—"}</span>
              </div>
              {product.category_name ? (
                <div className="detail-row">
                  <span>Collection</span>
                  <span>{product.category_name}</span>
                </div>
              ) : null}
              <div className="detail-row">
                <span>Turnaround</span>
                <span>{product.turnaround || settings.turnaround_note || "Confirmed on order"}</span>
              </div>
              <div className="detail-row">
                <span>Delivery</span>
                <span>
                  {threshold > 0
                    ? `Free over ${formatMoney(threshold, settings.currency)}`
                    : formatMoney(settings.shipping_fee_cents, settings.currency)}
                </span>
              </div>
            </div>

            <div className="shipping-note">
              <TruckIcon />
              <span>
                {settings.turnaround_note || shippingNote} {shippingNote}
              </span>
            </div>

            <div className="shipping-note" style={{ marginTop: 10 }}>
              <PrinterIcon />
              <span>
                Send artwork after ordering, or ask us to design it for you.
                Every job gets a proof before it goes on press.
              </span>
            </div>
          </div>
        </div>
      </div>

      {related.length > 0 ? (
        <section className="related">
          <div className="container">
            <div className="section-head">
              <div>
                <p className="eyebrow">Keep looking</p>
                <h2>You may also like</h2>
              </div>
              <Link href="/stores/ink-and-press#shop" className="btn btn-secondary btn-sm">
                Shop all
                <ArrowRightIcon />
              </Link>
            </div>
            <div className="product-grid">
              {related.map((item) => (
                <ProductCard
                  key={item.id}
                  product={item}
                  currency={settings.currency}
                  returnTo={`/product/${product.slug}`}
                />
              ))}
            </div>
          </div>
        </section>
      ) : (
        <div className="container">
          <section className="related">
            <div className="empty-state">
              <AsterMark />
              <h3>More work is on the press</h3>
              <p>
                This collection is updated regularly. In the meantime, browse
                everything currently in the studio.
              </p>
              <Link href="/stores/ink-and-press#shop" className="btn btn-primary">
                Shop the collection
              </Link>
            </div>
          </section>
        </div>
      )}
    </>
  );
}
