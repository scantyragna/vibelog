import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { updateOrderAction } from "@/app/actions/admin-orders";
import { FlashMessage } from "@/components/flash-message";
import {
  ArrowRightIcon,
  ExternalIcon,
  MailIcon,
  MapPinIcon,
} from "@/components/icons";
import { StatusBadge } from "@/components/status-badge";
import { SubmitButton } from "@/components/submit-button";
import { requireAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import {
  ORDER_STATUSES,
  getOrderById,
  getOrderEvents,
  getOrderItems,
} from "@/lib/orders";
import { getSettings } from "@/lib/settings";
import { firstParam, formatDateTime, orderStatusLabel } from "@/lib/utils";
import { ensureVoicemailThread, getVoicemailMessages } from "@/lib/voicemail";
import { VoicemailThread, type VoicemailMessageView } from "@/components/store/voicemail-thread";

type OrderDetailPageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export const metadata: Metadata = {
  title: "Order detail",
};

export default async function AdminOrderDetailPage({
  params,
  searchParams,
}: OrderDetailPageProps) {
  const { id } = await params;
  const query = await searchParams;
  const orderId = Number(id);

  if (!Number.isInteger(orderId) || orderId <= 0) notFound();

  const user = await requireAdmin();
  const order = await getOrderById(orderId, user.id);
  if (!order) notFound();

  const settings = await getSettings(user.id);
  const [items, orderEvents] = await Promise.all([
    getOrderItems(order.id),
    getOrderEvents(order.id),
  ]);
  const events = orderEvents.slice().reverse();
  const flash = firstParam(query.flash);
  const error = firstParam(query.error);
  const itemCount = items.reduce((total, item) => total + item.quantity, 0);
  const isCancelled = order.status === "cancelled";
  const db = getDb();
  const voicemailThread = await ensureVoicemailThread({
    kind: "order",
    reference: order.order_number,
    ownerId: user.id,
    participantEmail: order.email,
    accessToken: order.access_token,
  });
  const voicemailMessages: VoicemailMessageView[] = voicemailThread
    ? await getVoicemailMessages(voicemailThread.id)
    : [];
  const invoice = await db.prepare("SELECT * FROM invoices WHERE order_id = ? AND owner_id = ?").get(order.id, user.id) as
    | { invoice_number: string; status: string; subtotal_cents: number; shipping_cents: number; total_cents: number; issued_at: string }
    | undefined;

  return (
    <>
      <div className="admin-page-head">
        <div>
          <p className="eyebrow">Orders / {order.order_number}</p>
          <h1>{order.order_number}</h1>
          <p>
            Placed {formatDateTime(order.created_at)} · {itemCount}{" "}
            {itemCount === 1 ? "item" : "items"} ·{" "}
            {formatMoney(order.total_cents, settings.currency)}
          </p>
        </div>
        <div className="admin-head-actions">
          <StatusBadge status={order.status} />
          <a href={`mailto:${order.email}`} className="btn btn-secondary">
            <MailIcon />
            Email customer
          </a>
          <a
            href={`/order/${order.order_number}?token=${order.access_token}`}
            target="_blank"
            rel="noreferrer"
            className="btn btn-secondary"
          >
            <ExternalIcon />
            Customer view
          </a>
          <Link href="/admin/orders" className="btn btn-ghost">
            All orders
          </Link>
        </div>
      </div>

      {flash ? <FlashMessage className="admin-flash" message={flash} /> : null}
      {error ? (
        <FlashMessage className="admin-flash" message={error} tone="error" />
      ) : null}

      {isCancelled ? (
        <div className="alert alert-info" style={{ marginBottom: 20 }}>
          This order is cancelled. Stock was returned when it was cancelled and
          it cannot be reopened.
        </div>
      ) : null}

      <div className="order-detail-grid">
        <div>
          <section className="panel">
            <div className="panel-head">
              <h2>Items</h2>
              <span className="muted small">{itemCount} total</span>
            </div>
            <div className="table-wrap">
              <table className="data-table order-items-table">
                <thead>
                  <tr>
                    <th>Item</th>
                    <th>Qty</th>
                    <th>Unit price</th>
                    <th>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <div className="table-product">
                          <span className="table-thumb">
                            <img
                              src={item.product_image || "/images/placeholder.svg"}
                              alt=""
                            />
                          </span>
                          <span className="table-product-info">
                            <strong>{item.product_name}</strong>
                            {item.product_id ? (
                              <Link href={`/admin/products/${item.product_id}`}>
                                View product
                              </Link>
                            ) : (
                              <span>Product removed</span>
                            )}
                          </span>
                        </div>
                      </td>
                      <td>{item.quantity}</td>
                      <td>
                        {formatMoney(item.unit_price_cents, settings.currency)}
                      </td>
                      <td>
                        {formatMoney(
                          item.unit_price_cents * item.quantity,
                          settings.currency
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="panel-body">
              <div className="order-totals">
                <div className="summary-row">
                  <span>Subtotal</span>
                  <span>
                    {formatMoney(order.subtotal_cents, settings.currency)}
                  </span>
                </div>
                <div className="summary-row">
                  <span>Delivery</span>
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
            </div>
          </section>

          <section className="panel" style={{ marginTop: 20 }}>
            <div className="panel-head">
              <h2>Customer & delivery</h2>
            </div>
            <div className="panel-body">
              <div className="order-customer-grid">
                <div className="order-customer-block">
                  <h3>Contact</h3>
                  <p>
                    {order.customer_name}
                    <br />
                    <a href={`mailto:${order.email}`}>{order.email}</a>
                    {order.phone ? (
                      <>
                        <br />
                        <a href={`tel:${order.phone.replace(/\s/g, "")}`}>
                          {order.phone}
                        </a>
                      </>
                    ) : null}
                  </p>
                </div>
                <div className="order-customer-block">
                  <h3>Delivery address</h3>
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
              </div>

              {order.notes ? (
                <div className="shipping-note" style={{ marginTop: 20 }}>
                  <MapPinIcon />
                  <span>
                    <strong>Customer note:</strong> {order.notes}
                  </span>
                </div>
              ) : null}
            </div>
          </section>
        </div>

        <aside className="order-detail-side">
          <VoicemailThread
            threadId={voicemailThread?.id ?? null}
            role="owner"
            messages={voicemailMessages}
            title="Customer voicemail"
          />
          <section className="panel" style={{ marginBottom: 20 }}>
            <div className="panel-head"><h2>Invoice</h2></div>
            <div className="panel-body">
              {invoice ? (
                <>
                  <p><strong>{invoice.invoice_number}</strong></p>
                  <p className="muted small">Status: {invoice.status}</p>
                  <p className="muted small">Issued: {invoice.issued_at ? formatDateTime(invoice.issued_at) : "Pending"}</p>
                  <div className="summary-row"><span>Total</span><strong>{formatMoney(invoice.total_cents, settings.currency)}</strong></div>
                  <a
                    href={`/order/${order.order_number}?token=${order.access_token}`}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-secondary btn-block"
                    style={{ marginTop: 12 }}
                  >View customer invoice</a>
                </>
              ) : (
                <p className="muted small">Confirm this pending purchase to issue an invoice.</p>
              )}
            </div>
          </section>
          <section className="panel">
            <div className="panel-head">
              <h2>Update order</h2>
            </div>
            <form action={updateOrderAction} className="panel-body order-note-form">
              <input type="hidden" name="id" value={order.id} />

              <div className="field">
                <label className="label" htmlFor="status">
                  Status
                </label>
                <select
                  id="status"
                  name="status"
                  className="select"
                  defaultValue={order.status}
                  disabled={isCancelled}
                >
                  {ORDER_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {orderStatusLabel(status)}
                    </option>
                  ))}
                </select>
                {isCancelled ? (
                  <input type="hidden" name="status" value="cancelled" />
                ) : null}
                <span className="help">
                  Moving an order to cancelled returns its stock.
                </span>
              </div>

              <div className="field">
                <label className="label" htmlFor="admin_note">
                  Internal note
                </label>
                <textarea
                  id="admin_note"
                  name="admin_note"
                  className="textarea"
                  rows={5}
                  defaultValue={order.admin_note}
                  placeholder="Artwork approved, print queue, courier details..."
                />
              </div>

              <SubmitButton
                className="btn btn-primary btn-block"
                pendingText="Updating..."
              >
                Save order
              </SubmitButton>
            </form>
          </section>

          <section className="panel">
            <div className="panel-head">
              <h2>Timeline</h2>
            </div>
            <div className="panel-body">
              {events.length > 0 ? (
                <div className="timeline">
                  {events.map((event) => (
                    <div className="timeline-item" key={event.id}>
                      {event.message}
                      <span>{formatDateTime(event.created_at)}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="muted small">No activity recorded yet.</p>
              )}
            </div>
          </section>

          <section className="panel">
            <div className="panel-head">
              <h2>Quick links</h2>
            </div>
            <div className="panel-body">
              <Link href={`/admin/orders?q=${order.order_number}`} className="btn btn-secondary btn-block">
                Find matching orders
                <ArrowRightIcon />
              </Link>
              <a
                href={`/admin/inquiries?q=${encodeURIComponent(order.email)}`}
                className="btn btn-ghost btn-block"
                style={{ marginTop: 8 }}
              >
                Check customer enquiries
              </a>
            </div>
          </section>
        </aside>
      </div>
    </>
  );
}
