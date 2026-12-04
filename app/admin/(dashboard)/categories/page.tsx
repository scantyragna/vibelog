import type { Metadata } from "next";
import { CategoryEditor } from "@/components/admin/category-editor";
import { FlashMessage } from "@/components/flash-message";
import { getDb, toPlainRows } from "@/lib/db";
import type { CategoryWithCount } from "@/lib/types";
import { firstParam } from "@/lib/utils";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Categories",
};

type CategoriesPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function CategoriesPage({
  searchParams,
}: CategoriesPageProps) {
  const params = await searchParams;
  const flash = firstParam(params.flash);
  const error = firstParam(params.error);

  const user = await requireAdmin();
  const categories = toPlainRows(
    await getDb().prepare(
      `SELECT c.*, COUNT(p.id) AS product_count
       FROM categories c
       LEFT JOIN products p ON p.category_id = c.id AND p.owner_id = ?
       WHERE c.owner_id = ?
       GROUP BY c.id
       ORDER BY c.sort_order ASC, c.name ASC`
    ).all(user.id, user.id) as unknown as CategoryWithCount[]
  );

  return (
    <>
      <div className="admin-page-head">
        <div>
          <p className="eyebrow">Catalogue</p>
          <h1>Categories</h1>
          <p>
            Organise the collection into browsable groups. {categories.length}{" "}
            {categories.length === 1 ? "category" : "categories"} in use.
          </p>
        </div>
      </div>

      {flash ? <FlashMessage className="admin-flash" message={flash} /> : null}
      {error ? (
        <FlashMessage className="admin-flash" message={error} tone="error" />
      ) : null}

      <CategoryEditor />

      <div className="category-list">
        {categories.map((category) => (
          <CategoryEditor key={category.id} category={category} />
        ))}
      </div>

      {categories.length === 0 ? (
        <div className="panel">
          <div className="admin-empty">
            <h3>No categories yet</h3>
            <p>
              Add your first category above, then assign products to it from the
              product editor.
            </p>
          </div>
        </div>
      ) : null}
    </>
  );
}
