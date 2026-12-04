import type { Metadata } from "next";
import Link from "next/link";
import { updateCartAction } from "@/app/actions/cart";
import { FlashMessage } from "@/components/flash-message";
import {
  ArrowRightIcon,
  BagIcon,
  MinusIcon,
  PlusIcon,
  TruckIcon,
} from "@/components/icons";
import { getCart } from "@/lib/cart";
import { formatMoney } from "@/lib/money";
import { getSettings } from "@/lib/settings";
import { firstParam } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Your bag",
};

type CartPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function CartPage({ searchParams }: CartPageProps) {
  const params = await searchParams;
  const added = firstParam(params.added);
  const error = firstParam(params.error);
  const cart = await getCart();
  const settings = await getSettings();
  const threshold = Number(settings.free_shipping_threshold_cents);
  const progress =
    threshold > 0
      ? Math.min(100, Math.round((cart.subtotal_cents / threshold) * 100))
      : 0;

  return (
    <>
      <section className="page-intro">
        <div className="container">
          <p className="eyebrow">Your selection</p>
          <h1>Your bag</h1>
          <p>
            {cart.item_count > 0
              ? `${cart.item_count} ${cart.item_count === 1 ? "item" : "items"}, ready for us to check and produce.`
              : "A place for the print work you have chosen."}
          </p>
        </div>
      </section>

      <div className="container">
        {added ? (
          <FlashMessage
            className="store-flash"
            message="Added to your bag. Ready when you are."
          />
        ) : null}
        {error ? (
          <FlashMessage className="store-flash" message={error} tone="error" />
        ) : null}

        {cart.lines.length === 0 ? (
          <section className="section">
            <div className="empty-state">
              <BagIcon />
              <h3>Your bag is empty</h3>
              <p>
                Browse the print, design and signage services, then add what you
                need. We will confirm artwork before production.
              </p>
              <Link href="/stores/ink-and-press#shop" className="btn btn-primary">
                Browse the collection
              </Link>
            </div>
          </section>
        ) : (
          <div className="cart-layout">
            <div>
              <div className="cart-lines">
                {cart.lines.map((line) => (
                  <div className="cart-line" key={line.product.id}>
                    <Link
                      href={`/product/${line.product.slug}`}
                      className="cart-thumb"
                    >
                      <img
                        src={line.product.image || "/images/placeholder.svg"}
                        alt={line.product.name}
                      />
                    </Link>

                    <div className="cart-line-main">
                      {line.product.category_name ? (
                        <span className="product-cat">
                          {line.product.category_name}
                        </span>
                      ) : null}
                      <Link
                        href={`/product/${line.product.slug}`}
                        className="cart-line-title"
                      >
                        {line.product.name}
                      </Link>
                      <span className="cart-line-price">
                        {formatMoney(line.product.price_cents, settings.currency)}
                        {line.product.unit_label ? ` · ${line.product.unit_label}` : " each"}
                      </span>

                      <div className="cart-line-actions">
                        <form action={updateCartAction} className="qty-control">
                          <input
                            type="hidden"
                            name="product_id"
                            value={line.product.id}
                          />
                          <input type="hidden" name="redirect_to" value="/cart" />
                          <button
                            type="submit"
                            className="qty-btn"
                            name="quantity"
                            value={line.quantity - 1}
                            disabled={line.quantity <= 1}
                            aria-label="Decrease quantity"
                          >
                            <MinusIcon style={{ width: 12, height: 12 }} />
                          </button>
                          <span className="qty-value">{line.quantity}</span>
                          <button
                            type="submit"
                            className="qty-btn"
                            name="quantity"
                            value={line.quantity + 1}
                            disabled={line.quantity >= line.product.stock}
                            aria-label="Increase quantity"
                          >
                            <PlusIcon style={{ width: 12, height: 12 }} />
                          </button>
                        </form>

                        <form action={updateCartAction}>
                          <input
                            type="hidden"
                            name="product_id"
                            value={line.product.id}
                          />
                          <input type="hidden" name="redirect_to" value="/cart" />
                          <input type="hidden" name="remove" value="1" />
                          <button type="submit" className="link-button">
                            Remove
                          </button>
                        </form>
                      </div>
                    </div>

                    <div className="cart-line-total">
                      {formatMoney(line.line_total_cents, settings.currency)}
                    </div>
                  </div>
                ))}
              </div>

              <Link href="/stores/ink-and-press#shop" className="cart-continue">
                Continue shopping
              </Link>
            </div>

            <aside className="cart-aside">
              <div className="summary-card">
                <h2>Order summary</h2>

                {threshold > 0 ? (
                  <div className="shipping-meter">
                    {cart.free_shipping_unlocked ? (
                      <p>
                        <strong>Free shipping unlocked.</strong> A little treat
                        from us.
                      </p>
                    ) : (
                      <p>
                        You&apos;re{" "}
                        <strong>
                          {formatMoney(
                            cart.free_shipping_remaining_cents,
                            settings.currency
                          )}
                        </strong>{" "}
                        away from free shipping.
                      </p>
                    )}
                    <div className="meter-track">
                      <div
                        className="meter-fill"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  </div>
                ) : null}

                <div className="summary-row">
                  <span>Subtotal</span>
                  <span>
                    {formatMoney(cart.subtotal_cents, settings.currency)}
                  </span>
                </div>
                <div className="summary-row">
                  <span>Shipping</span>
                  <span>
                    {cart.shipping_cents === 0
                      ? "Free"
                      : formatMoney(cart.shipping_cents, settings.currency)}
                  </span>
                </div>
                <div className="summary-row total">
                  <span>Total</span>
                  <span>{formatMoney(cart.total_cents, settings.currency)}</span>
                </div>

                <Link href="/checkout" className="btn btn-primary btn-block">
                  Continue to checkout
                  <ArrowRightIcon />
                </Link>
                <p className="summary-note">
                  No payment is taken online. We will confirm artwork, delivery
                  and payment before production starts.
                </p>
              </div>

              <div className="shipping-note" style={{ background: "transparent" }}>
                <TruckIcon />
                <span>
                  We check artwork before production and confirm the delivery
                  details with you. No online payment is needed.
                </span>
              </div>
            </aside>
          </div>
        )}
      </div>
    </>
  );
}
