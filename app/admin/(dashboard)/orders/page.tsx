import type { Metadata } from "next";
import Link from "next/link";
import { FlashMessage } from "@/components/flash-message";
import { OrdersIcon, SearchIcon } from "@/components/icons";
import { StatusBadge } from "@/components/status-badge";
import { requireAdmin } from "@/lib/auth";
import { getDb, toPlainRows } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { ORDER_STATUSES, isOrderStatus } from "@/lib/orders";
import { getSettings } from "@/lib/settings";
import { getStorefrontUrl } from "@/lib/public-url";
import type { Order } from "@/lib/types";
import { firstParam, formatDate, orderStatusLabel } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Orders",
};

type OrdersPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

type OrderRow = Order & { item_count: number };

export default async function AdminOrdersPage({ searchParams }: OrdersPageProps) {
  const params = await searchParams;
  const q = firstParam(params.q).trim();
  const statusParam = firstParam(params.status);
  const status = isOrderStatus(statusParam) ? statusParam : "";
  const flash = firstParam(params.flash);
  const error = firstParam(params.error);

  const user = await requireAdmin();
  const db = getDb();
  const settings = await getSettings(user.id);
  const tenantStore = await db
    .prepare("SELECT slug, onboarding_complete FROM stores WHERE owner_id = ?")
    .get(user.id) as { slug: string; onboarding_complete: number } | undefined;
  const storefrontReady = tenantStore?.onboarding_complete === 1;

  const conditions: string[] = ["o.owner_id = ?"];
  const queryParams: (string | number)[] = [user.id];

  if (q) {
    conditions.push(
      "(o.order_number LIKE ? OR o.customer_name LIKE ? OR o.email LIKE ?)"
    );
    const like = `%${q}%`;
    queryParams.push(like, like, like);
  }

  if (status) {
    conditions.push("o.status = ?");
    queryParams.push(status);
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

  const orders = toPlainRows(
    await db.prepare(
      `SELECT o.*,
              COALESCE((SELECT SUM(quantity) FROM order_items WHERE order_id = o.id), 0) AS item_count
       FROM orders o
       ${where}
       ORDER BY o.created_at DESC, o.id DESC`
    ).all(...queryParams) as unknown as OrderRow[]
  );

  const total = await db
    .prepare("SELECT COUNT(*) AS count FROM orders WHERE owner_id = ?")
    .get(user.id) as { count: number };

  const open = await db
    .prepare(
      "SELECT COUNT(*) AS count FROM orders WHERE owner_id = ? AND status IN ('pending', 'confirmed', 'in_production', 'ready')"
    )
    .get(user.id) as { count: number };

  return (
    <>
      <div className="admin-page-head">
        <div>
          <p className="eyebrow">Fulfilment</p>
          <h1>Orders</h1>
          <p>
            {Number(total.count)} total · {Number(open.count)} open. Confirm
            artwork, move jobs through production and keep customers updated.
          </p>
        </div>
      </div>

      {flash ? <FlashMessage className="admin-flash" message={flash} /> : null}
      {error ? (
        <FlashMessage className="admin-flash" message={error} tone="error" />
      ) : null}

      <section className="panel">
        <form action="/admin/orders" method="get" className="admin-filter-bar">
          <div className="search-input-wrap">
            <SearchIcon />
            <input
              type="search"
              name="q"
              className="input"
              placeholder="Order number, customer or email"
              defaultValue={q}
            />
          </div>
          <select name="status" className="select" defaultValue={status}>
            <option value="">All statuses</option>
            {ORDER_STATUSES.map((item) => (
              <option key={item} value={item}>
                {orderStatusLabel(item)}
              </option>
            ))}
          </select>
          <button type="submit" className="btn btn-secondary btn-sm">
            Filter
          </button>
          {q || status ? (
            <Link href="/admin/orders" className="btn btn-ghost btn-sm">
              Reset
            </Link>
          ) : null}
        </form>

        {orders.length > 0 ? (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Placed</th>
                  <th>Items</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order.id}>
                    <td>
                      <strong>{order.order_number}</strong>
                    </td>
                    <td>
                      <div>{order.customer_name}</div>
                      <span className="muted small">{order.email}</span>
                    </td>
                    <td>{formatDate(order.created_at)}</td>
                    <td>{Number(order.item_count)}</td>
                    <td>{formatMoney(order.total_cents, settings.currency)}</td>
                    <td>
                      <StatusBadge status={order.status} />
                    </td>
                    <td>
                      <div className="table-actions">
                        <Link href={`/admin/orders/${order.id}`}>View</Link>
                        <a href={`mailto:${order.email}`}>Email</a>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="table-empty">
            {q || status ? (
              <>
                No orders match those filters.{" "}
                <Link href="/admin/orders">Clear filters</Link>
              </>
            ) : (
              <>
                <OrdersIcon
                  style={{
                    width: 24,
                    height: 24,
                    display: "inline",
                    verticalAlign: "-5px",
                    marginRight: 6,
                  }}
                />
                {storefrontReady && tenantStore?.slug ? (
                  <>
                    No orders yet. Place a test order from the{" "}
                    <a
                      href={getStorefrontUrl(tenantStore.slug)}
                      target="_blank"
                      rel="noreferrer"
                    >
                      storefront
                    </a>{" "}
                    to see it here.
                  </>
                ) : (
                  <>
                    No orders yet.{" "}
                    <Link href="/admin/onboarding">Finish setting up your storefront</Link>{" "}
                    before it can receive orders.
                  </>
                )}
              </>
            )}
          </div>
        )}
      </section>
    </>
  );
}
