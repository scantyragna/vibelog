"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import type { ActionState, Category } from "@/lib/types";
import { slugify } from "@/lib/utils";

async function uniqueCategorySlug(base: string, excludeId: number | null): Promise<string> {
  const db = getDb();
  const check = db.prepare(
    "SELECT 1 AS found FROM categories WHERE slug = ? AND id != ?"
  );
  let candidate = base;
  let suffix = 2;

  while (await check.get(candidate, excludeId ?? -1)) {
    candidate = `${base}-${suffix}`;
    suffix += 1;
  }

  return candidate;
}

export async function saveCategoryAction(
  _previous: ActionState,
  formData: FormData
): Promise<ActionState> {
  const user = await requireAdmin();

  const idRaw = String(formData.get("id") ?? "").trim();
  const id = idRaw ? Number(idRaw) : null;
  const db = getDb();

  if (idRaw && (!Number.isInteger(id) || Number(id) <= 0)) {
    return { error: "That category could not be found." };
  }

  if (id) {
    const existing = await db
      .prepare("SELECT id FROM categories WHERE id = ? AND owner_id = ?")
      .get(id, user.id);
    if (!existing) return { error: "That category could not be found." };
  }

  const name = String(formData.get("name") ?? "").trim();
  const slugInput = String(formData.get("slug") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const sortRaw = String(formData.get("sort_order") ?? "0").trim();
  const sortOrder = Number(sortRaw || 0);

  const fieldErrors: Record<string, string> = {};

  if (!name) {
    fieldErrors.name = "Give the category a name.";
  } else if (name.length > 80) {
    fieldErrors.name = "Keep the name under 80 characters.";
  }

  if (description.length > 500) {
    fieldErrors.description = "Keep the description under 500 characters.";
  }

  if (!Number.isInteger(sortOrder) || sortOrder < 0 || sortOrder > 9999) {
    fieldErrors.sort_order = "Use a whole number between 0 and 9,999.";
  }

  if (Object.keys(fieldErrors).length > 0) {
    return { fieldErrors };
  }

  const slug = await uniqueCategorySlug(slugify(slugInput || name), id ?? null);

  try {
    if (id) {
      await db.prepare(
        `UPDATE categories SET name = ?, slug = ?, description = ?, sort_order = ?
         WHERE id = ? AND owner_id = ?`
      ).run(name, slug, description, sortOrder, id, user.id);
    } else {
      await db.prepare(
        `INSERT INTO categories (owner_id, name, slug, description, sort_order)
         VALUES (?, ?, ?, ?, ?)`
      ).run(user.id, name, slug, description, sortOrder);
    }
  } catch (error) {
    console.error("Failed to save category:", error);
    return { error: "The category could not be saved. Please try again." };
  }

  revalidatePath("/", "layout");
  redirect(
    `/admin/categories?flash=${encodeURIComponent(
      id ? "Category updated." : "Category created."
    )}`
  );
}

export async function deleteCategoryAction(formData: FormData): Promise<void> {
  const user = await requireAdmin();

  const id = Number(formData.get("id"));
  if (!Number.isInteger(id) || id <= 0) {
    redirect("/admin/categories?error=That+category+could+not+be+found.");
  }

  const db = getDb();
  const category = await db
    .prepare("SELECT id, name FROM categories WHERE id = ? AND owner_id = ?")
    .get(id, user.id) as Pick<Category, "id" | "name"> | undefined;

  if (!category) {
    redirect("/admin/categories?error=That+category+could+not+be+found.");
  }

  const products = await db
    .prepare("SELECT COUNT(*) AS count FROM products WHERE category_id = ? AND owner_id = ?")
    .get(id, user.id) as { count: number };

  if (Number(products.count) > 0) {
    redirect(
      `/admin/categories?error=${encodeURIComponent(
        `Move or delete the products in ${category.name} before deleting it.`
      )}`
    );
  }

  await db.prepare("DELETE FROM categories WHERE id = ? AND owner_id = ?").run(id, user.id);
  revalidatePath("/", "layout");
  redirect(
    `/admin/categories?flash=${encodeURIComponent("Category deleted.")}`
  );
}
