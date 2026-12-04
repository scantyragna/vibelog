import type { Metadata } from "next";
import Link from "next/link";
import { ProductForm } from "@/components/admin/product-form";
import { getDb, toPlainRows } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import type { Category } from "@/lib/types";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = {
  title: "New product",
};

export default async function NewProductPage() {
  const user = await requireAdmin();
  const categories = toPlainRows(
    await getDb()
      .prepare("SELECT * FROM categories WHERE owner_id = ? ORDER BY sort_order ASC, name ASC")
      .all(user.id) as unknown as Category[]
  );
  const settings = await getSettings(user.id);

  return (
    <>
      <div className="admin-page-head">
        <div>
          <p className="eyebrow">Products / New</p>
          <h1>Add a product</h1>
          <p>Create a new piece for the collection. It stays a draft until you publish it.</p>
        </div>
        <div className="admin-head-actions">
          <Link href="/admin/products" className="btn btn-secondary">
            Back to products
          </Link>
        </div>
      </div>

      <ProductForm categories={categories} currency={settings.currency} />
    </>
  );
}
