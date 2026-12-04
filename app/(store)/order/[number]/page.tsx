import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowRightIcon,
  CheckCircleIcon,
  MailIcon,
  MapPinIcon,
} from "@/components/icons";
import { PrintButton } from "@/components/store/print-button";
import { StatusBadge } from "@/components/status-badge";
import { getDb } from "@/lib/db";
import {
  getOrderByAccess,
  getOrderByNumber,
  getOrderItems,
  getInvoiceByOrderId,
} from "@/lib/orders";
import { formatMoney } from "@/lib/money";
import { getSettings } from "@/lib/settings";
import { firstParam, formatDate, formatDateTime } from "@/lib/utils";
import { ensureVoicemailThread, getVoicemailMessages } from "@/lib/voicemail";
import { VoicemailThread, type VoicemailMessageView } from "@/components/store/voicemail-thread";

type OrderPageProps = {
  params: Promise<{ number: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ number: string }>;
}): Promise<Metadata> {
  const { number } = await params;
  const order = await getOrderByNumber(number);

  return {
    title: order ? `Order ${order.order_number}` : "Order not found",
  };
}

export default async function OrderPage({
  params,
  searchParams,
}: OrderPageProps) {
  const { number } = await params;
  const query = await searchParams;
  const token = firstParam(query.token);

  const order = await getOrderByAccess(number, token);
  if (!order) notFound();

  const settings = await getSettings(order.owner_id ?? undefined);
  const store = order.owner_id
    ? await getDb().prepare("SELECT slug FROM stores WHERE owner_id = ?").get(order.owner_id) as
        | { slug: string }
        | undefined
    : undefined;
  const [items, invoice] = await Promise.all([
    getOrderItems(order.id),
    getInvoiceByOrderId(order.id),
  ]);
  const firstName = order.customer_name.split(" ")[0];
  const itemCount = items.reduce((total, item) => total + item.quantity, 0);
  const voicemailThread = await ensureVoicemailThread({
    kind: "order",
    reference: order.order_number,
    ownerId: order.owner_id ?? 0,
    participantEmail: order.email,
    accessToken: token,
  });
  const voicemailMessages: VoicemailMessageView[] = voicemailThread
    ? await getVoicemailMessages(voicemailThread.id)
    : [];

  const heading =
    order.status === "cancelled"
      ? "This order was cancelled."
      : order.status === "delivered"
        ? "Delivered, with care."
        : order.status === "shipped"
          ? "On its way to you."
          : order.status === "ready"
            ? "Ready for collection."
            : order.status === "in_production"
              ? "In production."
              : "Thank you for your order.";

  const lead =
    order.status === "cancelled"
      ? `Hi ${firstName}, this order has been cancelled. If you have any questions, please contact the studio.`
      : `Hi ${firstName}, your purchase request is awaiting owner confirmation. We will email ${order.email} with the approved invoice, payment instructions and fulfilment details before it is confirmed.`;

  return (
    <div className="container">
      <div className="order-success">
        <div className="success-mark">
          <CheckCircleIcon />
        </div>
        <p className="eyebrow">
          {invoice?.status === "issued"
            ? `Invoice ${invoice.invoice_number} issued`
            : `Purchase request ${order.order_number}`}
        </p>
        <h1>{heading}</h1>
        <p className="lead">{lead}</p>
        {invoice?.status === "issued" ? (
          <div className="alert alert-info" style={{ marginTop: 20, textAlign: "left" }}>
            The owner confirmed this purchase and issued invoice {invoice.invoice_number}. Follow the approved payment and delivery instructions supplied by the store.
          </div>
        ) : order.status === "pending" ? (
          <div className="alert alert-info" style={{ marginTop: 20, textAlign: "left" }}>
            This is not an invoice yet. Your owner must review and confirm the purchase before it becomes an approved invoice.
          </div>
        ) : null}

        <div className="order-meta-strip">
          <span>
            Placed <strong>{formatDate(order.created_at)}</strong>
          </span>
          <span>
            Items <strong>{itemCount}</strong>
          </span>
          <span>
            Total{" "}
            <strong>{formatMoney(order.total_cents, settings.currency)}</strong>
          </span>
          <span>
            Status <StatusBadge status={order.status} />
          </span>
        </div>

        {order.status === "cancelled" ? (
          <div className="alert alert-info" style={{ marginTop: 20, textAlign: "left" }}>
            The stock from this order has been returned and no payment is due.
            You are welcome to place a new order at any time.
          </div>
        ) : null}

        <div className="order-card">
          <div className="order-card-head">
            <h2>Order details</h2>
            <span className="muted small">
              Placed {formatDateTime(order.created_at)}
            </span>
          </div>
          <div className="order-card-body">
            <div className="order-items">
              {items.map((item) => (
                <div className="order-item" key={item.id}>
                  <img
                    src={item.product_image || "/images/placeholder.svg"}
                    alt=""
                  />
                  <div>
                    <div className="order-item-name">{item.product_name}</div>
                    <div className="order-item-meta">
                      Qty {item.quantity} ·{" "}
                      {formatMoney(item.unit_price_cents, settings.currency)} each
                    </div>
                  </div>
                  <div className="order-item-price">
                    {formatMoney(
                      item.unit_price_cents * item.quantity,
                      settings.currency
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="order-totals">
              <div className="summary-row">
                <span>Subtotal</span>
                <span>
                  {formatMoney(order.subtotal_cents, settings.currency)}
                </span>
              </div>
              <div className="summary-row">
                <span>Shipping</span>
                <span>
                  {order.shipping_cents === 0
                    ? "Free"
                    : formatMoney(order.shipping_cents, settings.currency)}
                </span>
              </div>
              <div className="summary-row total">
                <span>Total</span>
                <span>{formatMoney(order.total_cents, settings.currency)}</span>
              </div>
            </div>

            <div className="order-address-grid">
              <div>
                <h3>
                  <MapPinIcon
                    style={{
                      width: 13,
                      height: 13,
                      display: "inline",
                      verticalAlign: "-2px",
                      marginRight: 5,
                    }}
                  />
                  Delivery address
                </h3>
                <p>
                  {order.customer_name}
                  <br />
                  {order.address}
                  <br />
                  {order.city}
                  {order.region ? `, ${order.region}` : ""} {order.postal_code}
                  <br />
                  {order.country}
                </p>
              </div>
              <div>
                <h3>
                  <MailIcon
                    style={{
                      width: 13,
                      height: 13,
                      display: "inline",
                      verticalAlign: "-2px",
                      marginRight: 5,
                    }}
                  />
                  Contact
                </h3>
                <p>
                  {order.customer_name}
                  <br />
                  {order.email}
                  {order.phone ? (
                    <>
                      <br />
                      {order.phone}
                    </>
                  ) : null}
                </p>
              </div>
            </div>

            {order.notes ? (
              <div className="shipping-note" style={{ marginTop: 22 }}>
                <span>
                  <strong>Order note:</strong> {order.notes}
                </span>
              </div>
            ) : null}
          </div>
        </div>
        <VoicemailThread
          threadId={voicemailThread?.id ?? null}
          role="customer"
          accessToken={token}
          messages={voicemailMessages}
        />

        <div className="order-actions">
          <Link href={store?.slug ? `/stores/${store.slug}#shop` : "/#shop"} className="btn btn-primary">
            Continue shopping
            <ArrowRightIcon />
          </Link>
          <PrintButton />
          <Link href="/orders" className="btn btn-secondary">
            Track another order
          </Link>
        </div>

        <p className="muted small" style={{ marginTop: 24 }}>
          Questions about this order? Email{" "}
          <a
            href={`mailto:${settings.contact_email}`}
            style={{ textDecoration: "underline" }}
          >
            {settings.contact_email}
          </a>{" "}
          and quote {order.order_number}.
        </p>
      </div>
    </div>
  );
}
