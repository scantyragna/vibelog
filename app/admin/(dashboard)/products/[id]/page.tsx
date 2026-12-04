import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { deleteProductAction } from "@/app/actions/admin-products";
import { ProductForm } from "@/components/admin/product-form";
import { ConfirmButton } from "@/components/confirm-button";
import { getDb, toPlainRow, toPlainRows } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { requireAdmin } from "@/lib/auth";
import type { Category, Product } from "@/lib/types";
import { formatDateTime } from "@/lib/utils";

type EditProductPageProps = {
  params: Promise<{ id: string }>;
};

export const metadata: Metadata = {
  title: "Edit product",
};

export default async function EditProductPage({ params }: EditProductPageProps) {
  const { id } = await params;
  const productId = Number(id);

  if (!Number.isInteger(productId) || productId <= 0) notFound();

  const user = await requireAdmin();
  const db = getDb();
  const product = toPlainRow(
    await db.prepare("SELECT * FROM products WHERE id = ? AND owner_id = ?").get(productId, user.id) as
      | Product
      | undefined
  );

  if (!product) notFound();

  const categories = toPlainRows(
    await db.prepare("SELECT * FROM categories WHERE owner_id = ? ORDER BY sort_order ASC, name ASC")
      .all(user.id) as unknown as Category[]
  );
  const settings = await getSettings(user.id);

  return (
    <>
      <div className="admin-page-head">
        <div>
          <p className="eyebrow">Products / Edit</p>
          <h1>{product.name}</h1>
          <p>
            {product.sku || "No SKU"} · last updated{" "}
            {formatDateTime(product.updated_at)}
          </p>
        </div>
        <div className="admin-head-actions">
          {product.published ? (
            <a
              href={`/product/${product.slug}`}
              target="_blank"
              rel="noreferrer"
              className="btn btn-secondary"
            >
              View in store
            </a>
          ) : (
            <span className="badge">Draft - not visible</span>
          )}
          <form action={deleteProductAction}>
            <input type="hidden" name="id" value={product.id} />
            <ConfirmButton
              className="btn btn-danger"
              message={`Delete "${product.name}"? This cannot be undone. Past orders keep their item details.`}
            >
              Delete
            </ConfirmButton>
          </form>
          <Link href="/admin/products" className="btn btn-secondary">
            All products
          </Link>
        </div>
      </div>

      <ProductForm
        product={product}
        categories={categories}
        currency={settings.currency}
      />
    </>
  );
}
