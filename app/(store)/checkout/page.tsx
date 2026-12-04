import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CheckoutForm } from "@/components/store/checkout-form";
import { ArrowLeftIcon, TruckIcon } from "@/components/icons";
import { getCart } from "@/lib/cart";
import { formatMoney } from "@/lib/money";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = {
  title: "Checkout",
};

export default async function CheckoutPage() {
  const cart = await getCart();
  const settings = await getSettings();

  if (cart.lines.length === 0) {
    redirect("/cart");
  }

  return (
    <>
      <section className="page-intro">
        <div className="container">
          <p className="eyebrow">Almost there</p>
          <h1>Checkout</h1>
          <p>
            Tell us where the finished work is going. We will confirm artwork
            and payment before anything goes on press.
          </p>
        </div>
      </section>

      <div className="container">
        <div className="checkout-layout">
          <div>
            <CheckoutForm />
            <Link href="/cart" className="cart-continue">
              <ArrowLeftIcon
                style={{
                  width: 13,
                  height: 13,
                  display: "inline",
                  verticalAlign: "-2px",
                  marginRight: 5,
                }}
              />
              Back to your bag
            </Link>
          </div>

          <aside className="cart-aside">
            <div className="summary-card">
              <h2>Your order</h2>

              <div className="mini-lines">
                {cart.lines.map((line) => (
                  <div className="mini-line" key={line.product.id}>
                    <img
                      src={line.product.image || "/images/placeholder.svg"}
                      alt=""
                    />
                    <div>
                      <div className="mini-line-name">{line.product.name}</div>
                      <div className="mini-line-meta">Qty {line.quantity}</div>
                    </div>
                    <div className="mini-line-price">
                      {formatMoney(line.line_total_cents, settings.currency)}
                    </div>
                  </div>
                ))}
              </div>

              <div className="summary-row">
                <span>Subtotal</span>
                <span>{formatMoney(cart.subtotal_cents, settings.currency)}</span>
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

              <div className="shipping-note">
                <TruckIcon />
                <span>
                  We will confirm artwork and production time after you place the
                  order. You will get an order number immediately.
                </span>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </>
  );
}
