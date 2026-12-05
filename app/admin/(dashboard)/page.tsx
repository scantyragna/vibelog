import type { Metadata } from "next";
import Link from "next/link";
import {
  CreditCardIcon,
  FolderIcon,
  OrdersIcon,
  PackageIcon,
  PlusIcon,
  SettingsIcon,
  TrendIcon,
  UsersIcon,
} from "@/components/icons";
import { StatusBadge } from "@/components/status-badge";
import { formatMoney } from "@/lib/money";
import {
  getDashboardStats,
  getLowStockProducts,
  getRecentOrders,
  getSalesLast7Days,
} from "@/lib/orders";
import { getSettings } from "@/lib/settings";
import { requireAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { formatDate } from "@/lib/utils";
import { getStorefrontUrl } from "@/lib/public-url";

export const metadata: Metadata = {
  title: "Overview",
};

export default async function AdminDashboardPage() {
  const user = await requireAdmin();
  const tenantStore = await getDb().prepare("SELECT name, slug, onboarding_complete FROM stores WHERE owner_id = ?").get(user.id) as
    | { name: string; slug: string; onboarding_complete: number }
    | undefined;
  const settings = await getSettings(user.id);
  const storeName = tenantStore?.name || settings.store_name;
  const storeSlug = tenantStore?.slug;
  const storefrontReady = tenantStore?.onboarding_complete === 1;
  const storefrontUrl = storefrontReady && storeSlug
    ? getStorefrontUrl(storeSlug)
    : "/admin/onboarding";
  const storeCurrency = settings.currency;
  const [stats, recentOrders, lowStock, sales] = await Promise.all([
    getDashboardStats(user.id),
    getRecentOrders(user.id, 6),
    getLowStockProducts(user.id, 5),
    getSalesLast7Days(user.id),
  ]);
  const maxSales = Math.max(1, ...sales.map((day) => day.totalCents));
  const hasSales = sales.some((day) => day.totalCents > 0);

  return (
    <>
      <div className="admin-page-head">
        <div>
          <p className="eyebrow">Overview</p>
          <h1>Good to see you. Ready to grow.</h1>
          <p>{storeName} is looking lively. Here is today’s shop pulse.</p>
        </div>
        <div className="admin-head-actions">
          <Link href="/admin/products/new" className="btn btn-primary">
            <PlusIcon />
            Add product
          </Link>
          <a
            href={storefrontUrl}
            target={storefrontReady ? "_blank" : undefined}
            rel={storefrontReady ? "noreferrer" : undefined}
            className="btn btn-secondary"
          >
            {storefrontReady ? "View store" : "Finish store setup"}
          </a>
        </div>
      </div>

      {stats.openOrderCount > 0 ? (
        <div className="dashboard-hero">
          <div>
            <h2>
              {stats.openOrderCount}{" "}
              {stats.openOrderCount === 1 ? "order needs" : "orders need"} your
              attention
            </h2>
            <p>
              New and in-progress orders are waiting to be confirmed, packed or
              sent on their way.
            </p>
          </div>
          <Link href="/admin/orders?status=pending" className="btn btn-light">
            Review orders
          </Link>
        </div>
      ) : null}

      <div className="quick-actions">
        <Link href="/admin/orders">
          <OrdersIcon />
          Manage orders
        </Link>
        <Link href="/admin/products">
          <PackageIcon />
          Products
        </Link>
        <Link href="/admin/categories">
          <FolderIcon />
          Categories
        </Link>
        <Link href="/admin/settings">
          <SettingsIcon />
          Store settings
        </Link>
      </div>

      <div className="stat-grid">
        <div className="stat-card">
          <div className="stat-label">
            Revenue <TrendIcon />
          </div>
          <div className="stat-value">
            {formatMoney(stats.revenueCents, storeCurrency)}
          </div>
          <div className="stat-hint">Excludes cancelled orders</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">
            Orders <OrdersIcon />
          </div>
          <div className="stat-value">{stats.orderCount}</div>
          <div className="stat-hint">
            {stats.openOrderCount} open ·{" "}
            {stats.orderCount - stats.openOrderCount} closed
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">
            Customers <UsersIcon />
          </div>
          <div className="stat-value">{stats.customerCount}</div>
          <div className="stat-hint">Unique email addresses</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">
            Products <PackageIcon />
          </div>
          <div className="stat-value">{stats.productCount}</div>
          <div className="stat-hint">
            {stats.publishedCount} live ·{" "}
            {stats.productCount - stats.publishedCount} drafts
          </div>
        </div>
      </div>

      <div className="admin-grid-2">
        <section className="panel">
          <div className="panel-head">
            <h2>Sales · last 7 days</h2>
            <Link href="/admin/orders">All orders</Link>
          </div>
          {hasSales ? (
            <div className="chart">
              {sales.map((day) => (
                <div className="chart-col" key={day.day}>
                  <div
                    className={`chart-bar ${day.totalCents > 0 ? "has-sales" : ""}`}
                    style={{
                      height: `${Math.max(3, Math.round((day.totalCents / maxSales) * 118))}px`,
                    }}
                  >
                    <span>
                      {formatMoney(day.totalCents, settings.currency)}
                    </span>
                  </div>
                  <span className="chart-label">{day.label}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="chart-empty">
              No sales in the last 7 days. Your storefront is ready when you are.
            </div>
          )}
        </section>

        <section className="panel">
          <div className="panel-head">
            <h2>Low stock</h2>
            <Link href="/admin/products">All products</Link>
          </div>
          {lowStock.length > 0 ? (
            <div className="low-stock-list">
              {lowStock.map((product) => (
                <Link
                  href={`/admin/products/${product.id}`}
                  className="low-stock-item"
                  key={product.id}
                >
                  <span className="table-thumb">
                    <img
                      src={product.image || "/images/placeholder.svg"}
                      alt=""
                    />
                  </span>
                  <span className="low-stock-info">
                    <strong>{product.name}</strong>
                    <span>{product.category_name ?? "Uncategorised"}</span>
                  </span>
                  <span
                    className={`low-stock-qty ${product.stock === 0 ? "out" : ""}`}
                  >
                    {product.stock === 0 ? "Sold out" : `${product.stock} left`}
                  </span>
                </Link>
              ))}
            </div>
          ) : (
            <div className="admin-empty">
              <PackageIcon />
              <h3>Well stocked</h3>
              <p>Nothing is running low right now. Nice work.</p>
            </div>
          )}
        </section>
      </div>

      <section className="panel" style={{ marginTop: 20 }}>
        <div className="panel-head">
          <h2>Recent orders</h2>
          <Link href="/admin/orders">View all orders</Link>
        </div>
        {recentOrders.length > 0 ? (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Placed</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {recentOrders.map((order) => (
                  <tr key={order.id}>
                    <td>
                      <strong>{order.order_number}</strong>
                    </td>
                    <td>
                      <div>{order.customer_name}</div>
                      <span className="muted small">{order.email}</span>
                    </td>
                    <td>{formatDate(order.created_at)}</td>
                    <td>{formatMoney(order.total_cents, settings.currency)}</td>
                    <td>
                      <StatusBadge status={order.status} />
                    </td>
                    <td>
                      <div className="table-actions">
                        <Link href={`/admin/orders/${order.id}`}>View</Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="table-empty">
            No orders yet.{" "}
            <a
              href={storefrontUrl}
              target={storefrontReady ? "_blank" : undefined}
              rel={storefrontReady ? "noreferrer" : undefined}
            >
              {storefrontReady ? "Place a sample order" : "Finish store setup"}
            </a>{" "}
            {storefrontReady ? "from the storefront to see it here." : "to publish your store before customers can visit."}
          </div>
        )}
      </section>
    </>
  );
}
