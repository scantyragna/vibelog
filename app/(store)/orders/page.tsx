import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRightIcon, SearchIcon } from "@/components/icons";
import { StatusBadge } from "@/components/status-badge";
import { getOrderByLookup, getOrderItems } from "@/lib/orders";
import { formatMoney } from "@/lib/money";
import { getSettings } from "@/lib/settings";
import { formatDate, formatDateTime, firstParam } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Track an order",
};

type OrdersPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function OrdersPage({ searchParams }: OrdersPageProps) {
  const params = await searchParams;
  const number = firstParam(params.number).trim();
  const email = firstParam(params.email).trim();
  const submitted = Boolean(number || email);

  let order = null;
  let lookupError = "";

  if (submitted) {
    if (!number || !email) {
      lookupError = "Enter both your order number and the email used at checkout.";
    } else {
      order = (await getOrderByLookup(number, email)) ?? null;
      if (!order) {
        lookupError =
          "We couldn't find an order with those details. Check the order number and try the email used at checkout.";
      }
    }
  }

  const settings = await getSettings();
  const items = order ? await getOrderItems(order.id) : [];
  const itemCount = items.reduce((total, item) => total + item.quantity, 0);

  return (
    <>
      <section className="page-intro">
        <div className="container">
          <p className="eyebrow">Order lookup</p>
          <h1>Track an order</h1>
          <p>
            Enter the order number from your confirmation screen, along with the
            email you used at checkout.
          </p>
        </div>
      </section>

      <div className="container section">
        <div className="lookup-card">
          <h2>Find your order</h2>
          <p>Both details are needed to keep your order private.</p>

          <form action="/orders" method="get" className="form-stack">
            <div className="field">
              <label className="label" htmlFor="number">
                Order number
              </label>
              <input
                id="number"
                name="number"
                className="input"
                placeholder="IP-XXXXXX"
                defaultValue={number}
                autoComplete="off"
              />
            </div>
            <div className="field">
              <label className="label" htmlFor="email">
                Email address
              </label>
              <input
                id="email"
                name="email"
                type="email"
                className="input"
                placeholder="you@example.com"
                defaultValue={email}
                autoComplete="email"
              />
            </div>
            <button type="submit" className="btn btn-primary">
              <SearchIcon />
              Find order
            </button>
          </form>

          {lookupError ? (
            <div className="alert alert-error" style={{ marginTop: 20 }} role="status">
              {lookupError}
            </div>
          ) : null}

          {order ? (
            <div className="lookup-result">
              <div className="order-card">
                <div className="order-card-head">
                  <div>
                    <span className="eyebrow">Order</span>
                    <h2>{order.order_number}</h2>
                  </div>
                  <StatusBadge status={order.status} />
                </div>
                <div className="order-card-body">
                  <div className="summary-row">
                    <span>Placed</span>
                    <span>{formatDateTime(order.created_at)}</span>
                  </div>
                  <div className="summary-row">
                    <span>Items</span>
                    <span>
                      {itemCount} {itemCount === 1 ? "item" : "items"}
                    </span>
                  </div>
                  <div className="summary-row">
                    <span>Total</span>
                    <span>{formatMoney(order.total_cents, settings.currency)}</span>
                  </div>
                  <div className="summary-row">
                    <span>Delivery to</span>
                    <span>
                      {order.city}, {order.country}
                    </span>
                  </div>
                  <div className="summary-row total">
                    <span>Order date</span>
                    <span>{formatDate(order.created_at)}</span>
                  </div>
                  <div style={{ marginTop: 20 }}>
                    <Link
                      href={`/order/${order.order_number}?token=${order.access_token}`}
                      className="btn btn-primary"
                    >
                      View order details
                      <ArrowRightIcon />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </>
  );
}
