import type { Metadata } from "next";
import Link from "next/link";
import {
  deleteProductAction,
  toggleProductAction,
} from "@/app/actions/admin-products";
import { ConfirmButton } from "@/components/confirm-button";
import { FlashMessage } from "@/components/flash-message";
import { PlusIcon, SearchIcon } from "@/components/icons";
import { getDb, toPlainRows } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { getSettings } from "@/lib/settings";
import { requireAdmin } from "@/lib/auth";
import type { Category, ProductWithCategory } from "@/lib/types";
import { firstParam } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Products",
};

type ProductsPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default function AdminProductsPage({ searchParams }: ProductsPageProps) {
  return <ProductsContent searchParams={searchParams} />;
}

async function ProductsContent({ searchParams }: ProductsPageProps) {
  const params = await searchParams;
  const q = firstParam(params.q).trim();
  const status = firstParam(params.status);
  const category = firstParam(params.category);
  const flash = firstParam(params.flash);
  const error = firstParam(params.error);

  const user = await requireAdmin();
  const db = getDb();
  const settings = await getSettings(user.id);
  const categories = toPlainRows(
    await db.prepare("SELECT * FROM categories WHERE owner_id = ? ORDER BY sort_order ASC, name ASC")
      .all(user.id) as unknown as Category[]
  );

  const conditions: string[] = ["p.owner_id = ?"];
  const queryParams: (string | number)[] = [user.id];
  if (q) {
    conditions.push("(p.name LIKE ? OR p.sku LIKE ?)");
    queryParams.push(`%${q}%`, `%${q}%`);
  }

  if (status === "live") conditions.push("p.published = 1");
  if (status === "draft") conditions.push("p.published = 0");

  if (category) {
    conditions.push("c.slug = ?");
    queryParams.push(category);
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

  const products = toPlainRows(
    await db.prepare(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       ${where}
       ORDER BY p.updated_at DESC, p.id DESC`
    ).all(...queryParams) as unknown as ProductWithCategory[]
  );

  const total = await db
    .prepare("SELECT COUNT(*) AS count FROM products WHERE owner_id = ?")
    .get(user.id) as { count: number };

  return (
    <>
      <div className="admin-page-head">
        <div>
          <p className="eyebrow">Catalogue</p>
          <h1>Products</h1>
          <p>
            {Number(total.count)} total · manage pricing, stock and visibility.
          </p>
        </div>
        <div className="admin-head-actions">
          <Link href="/admin/products/new" className="btn btn-primary">
            <PlusIcon />
            Add product
          </Link>
        </div>
      </div>

      {flash ? <FlashMessage className="admin-flash" message={flash} /> : null}
      {error ? (
        <FlashMessage className="admin-flash" message={error} tone="error" />
      ) : null}

      <section className="panel">
        <form action="/admin/products" method="get" className="admin-filter-bar">
          <div className="search-input-wrap">
            <SearchIcon />
            <input
              type="search"
              name="q"
              className="input"
              placeholder="Search name or SKU"
              defaultValue={q}
            />
          </div>
          <select name="category" className="select" defaultValue={category}>
            <option value="">All categories</option>
            {categories.map((item) => (
              <option key={item.id} value={item.slug}>
                {item.name}
              </option>
            ))}
          </select>
          <select name="status" className="select" defaultValue={status}>
            <option value="">All statuses</option>
            <option value="live">Live</option>
            <option value="draft">Draft</option>
          </select>
          <button type="submit" className="btn btn-secondary btn-sm">
            Filter
          </button>
          {q || status || category ? (
            <Link href="/admin/products" className="btn btn-ghost btn-sm">
              Reset
            </Link>
          ) : null}
        </form>

        {products.length > 0 ? (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Stock</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.map((product) => (
                  <tr key={product.id}>
                    <td>
                      <div className="table-product">
                        <span className="table-thumb">
                          <img
                            src={product.image || "/images/placeholder.svg"}
                            alt=""
                          />
                        </span>
                        <span className="table-product-info">
                          <strong>{product.name}</strong>
                          <span>{product.sku || "No SKU"}</span>
                        </span>
                      </div>
                    </td>
                    <td>{product.category_name ?? "—"}</td>
                    <td>
                      <div>{formatMoney(product.price_cents, settings.currency)}</div>
                      {product.compare_at_cents ? (
                        <span className="muted small">
                          {formatMoney(product.compare_at_cents, settings.currency)}
                        </span>
                      ) : null}
                    </td>
                    <td>
                      <span
                        style={{
                          color:
                            product.stock === 0
                              ? "var(--danger)"
                              : product.stock <= 5
                                ? "var(--amber)"
                                : undefined,
                          fontWeight: product.stock <= 5 ? 600 : undefined,
                        }}
                      >
                        {product.stock}
                      </span>
                    </td>
                    <td>
                      {product.published ? (
                        <span className="badge badge-moss">Live</span>
                      ) : (
                        <span className="badge">Draft</span>
                      )}
                    </td>
                    <td>
                      <div className="table-actions">
                        <Link href={`/admin/products/${product.id}`}>Edit</Link>
                        {product.published ? (
                          <a
                            href={`/product/${product.slug}`}
                            target="_blank"
                            rel="noreferrer"
                          >
                            View
                          </a>
                        ) : null}
                        <form action={toggleProductAction}>
                          <input type="hidden" name="id" value={product.id} />
                          <button type="submit">
                            {product.published ? "Unpublish" : "Publish"}
                          </button>
                        </form>
                        <form action={deleteProductAction}>
                          <input type="hidden" name="id" value={product.id} />
                          <ConfirmButton
                            message={`Delete "${product.name}"? This cannot be undone. Past orders keep their item details.`}
                          >
                            Delete
                          </ConfirmButton>
                        </form>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="table-empty">
            {q || status || category ? (
              <>
                No products match those filters.{" "}
                <Link href="/admin/products">Clear filters</Link>
              </>
            ) : (
              <>
                No products yet.{" "}
                <Link href="/admin/products/new">Add your first product</Link>.
              </>
            )}
          </div>
        )}
      </section>
    </>
  );
}
