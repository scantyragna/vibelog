"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { parseMoneyToCents } from "@/lib/money";
import type { ActionState, Product } from "@/lib/types";
import { deleteUploadedImage, isValidImageSource, saveImageUpload } from "@/lib/uploads";
import { slugify } from "@/lib/utils";

async function uniqueSlug(base: string, excludeId: number | null): Promise<string> {
  const db = getDb();
  const check = db.prepare(
    "SELECT 1 AS found FROM products WHERE slug = ? AND id != ?"
  );
  let candidate = base;
  let suffix = 2;

  while (await check.get(candidate, excludeId ?? -1)) {
    candidate = `${base}-${suffix}`;
    suffix += 1;
  }

  return candidate;
}

export async function saveProductAction(
  _previous: ActionState,
  formData: FormData
): Promise<ActionState> {
  const owner = await requireAdmin();

  const idRaw = String(formData.get("id") ?? "").trim();
  const id = idRaw ? Number(idRaw) : null;
  const db = getDb();

  if (idRaw && (!Number.isInteger(id) || Number(id) <= 0)) {
    return { error: "That product could not be found." };
  }

  const existing = id
    ? (await db.prepare("SELECT * FROM products WHERE id = ? AND owner_id = ?").get(id, owner.id) as
        | Product
        | undefined)
    : undefined;

  if (id && !existing) {
    return { error: "That product could not be found." };
  }

  const name = String(formData.get("name") ?? "").trim();
  const slugInput = String(formData.get("slug") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const categoryRaw = String(formData.get("category_id") ?? "").trim();
  const priceRaw = String(formData.get("price") ?? "").trim();
  const compareRaw = String(formData.get("compare_at_price") ?? "").trim();
  const sku = String(formData.get("sku") ?? "").trim();
  const stockRaw = String(formData.get("stock") ?? "").trim();
  const imageUrl = String(formData.get("image_url") ?? "").trim();
  const unitLabel = String(formData.get("unit_label") ?? "").trim();
  const turnaround = String(formData.get("turnaround") ?? "").trim();
  const madeToOrder = formData.get("made_to_order") === "on" ? 1 : 0;
  const published = formData.get("published") === "on" ? 1 : 0;
  const featured = formData.get("featured") === "on" ? 1 : 0;
  const imageFile = formData.get("image_file");

  const fieldErrors: Record<string, string> = {};

  if (!name) {
    fieldErrors.name = "Give the product a name.";
  } else if (name.length > 120) {
    fieldErrors.name = "Keep the name under 120 characters.";
  }

  if (description.length > 5000) {
    fieldErrors.description = "Keep the description under 5,000 characters.";
  }

  if (sku.length > 60) {
    fieldErrors.sku = "Keep the SKU under 60 characters.";
  }

  if (unitLabel.length > 80) {
    fieldErrors.unit_label = "Keep the pricing unit under 80 characters.";
  }

  if (turnaround.length > 80) {
    fieldErrors.turnaround = "Keep the turnaround under 80 characters.";
  }

  const priceCents = parseMoneyToCents(priceRaw);
  if (priceCents === null) {
    fieldErrors.price = "Enter a valid price.";
  } else if (priceCents <= 0) {
    fieldErrors.price = "Price must be greater than zero.";
  }

  let compareAtCents: number | null = null;
  if (compareRaw) {
    compareAtCents = parseMoneyToCents(compareRaw);
    if (compareAtCents === null) {
      fieldErrors.compare_at_price = "Enter a valid compare-at price.";
    } else if (compareAtCents === 0) {
      compareAtCents = null;
    } else if (priceCents !== null && compareAtCents <= priceCents) {
      fieldErrors.compare_at_price =
        "Compare-at price must be higher than the selling price.";
    }
  }

  const stock = Number(stockRaw);
  if (!Number.isInteger(stock) || stock < 0 || stock > 999999) {
    fieldErrors.stock = "Enter a whole number of 0 or more.";
  }

  let categoryId: number | null = null;
  if (categoryRaw) {
    const parsed = Number(categoryRaw);
    const category = await db
      .prepare("SELECT id FROM categories WHERE id = ? AND owner_id = ?")
      .get(parsed, owner.id);
    if (!category) {
      fieldErrors.category_id = "Choose a valid category.";
    } else {
      categoryId = parsed;
    }
  }

  if (!isValidImageSource(imageUrl)) {
    fieldErrors.image = "Use an http(s) image URL or an uploaded file.";
  }

  if (Object.keys(fieldErrors).length > 0) {
    return { fieldErrors };
  }

  let image = imageUrl;
  let uploadedImage: string | null = null;

  if (imageFile instanceof File && imageFile.size > 0) {
    const upload = await saveImageUpload(imageFile);
    if (!upload.ok) {
      return { fieldErrors: { image: upload.error } };
    }
    image = upload.path;
    uploadedImage = upload.path;
  }

  const slug = await uniqueSlug(slugify(slugInput || name), id ?? null);
  const now = new Date().toISOString();

  try {
    if (id && existing) {
      await db.prepare(
        `UPDATE products SET
          category_id = ?, name = ?, slug = ?, description = ?, price_cents = ?,
          compare_at_cents = ?, sku = ?, stock = ?, image = ?, unit_label = ?,
          turnaround = ?, made_to_order = ?, featured = ?, published = ?,
          updated_at = ?
        WHERE id = ? AND owner_id = ?`
      ).run(
        categoryId,
        name,
        slug,
        description,
        priceCents as number,
        compareAtCents,
        sku,
        stock,
        image,
        unitLabel,
        turnaround,
        madeToOrder,
        featured,
        published,
        now,
        id,
        owner.id
      );

      if (
        uploadedImage &&
        existing.image &&
        existing.image !== uploadedImage &&
        existing.image.startsWith("/uploads/")
      ) {
        await deleteUploadedImage(existing.image);
      }
    } else {
      await db.prepare(
        `INSERT INTO products (
          owner_id, category_id, name, slug, description, price_cents, compare_at_cents,
          sku, stock, image, unit_label, turnaround, made_to_order, featured,
          published, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        owner.id,
        categoryId,
        name,
        slug,
        description,
        priceCents as number,
        compareAtCents,
        sku,
        stock,
        image,
        unitLabel,
        turnaround,
        madeToOrder,
        featured,
        published,
        now,
        now
      );
    }
  } catch (error) {
    console.error("Failed to save product:", error);
    if (uploadedImage) await deleteUploadedImage(uploadedImage);
    return {
      error: "The product could not be saved. Please check the fields and try again.",
    };
  }

  revalidatePath("/", "layout");
  redirect(
    `/admin/products?flash=${encodeURIComponent(
      id ? "Product updated." : "Product created."
    )}`
  );
}

export async function deleteProductAction(formData: FormData): Promise<void> {
  const owner = await requireAdmin();

  const id = Number(formData.get("id"));
  if (!Number.isInteger(id) || id <= 0) {
    redirect("/admin/products?error=That+product+could+not+be+found.");
  }

  const db = getDb();
  const product = await db
    .prepare("SELECT id, image FROM products WHERE id = ? AND owner_id = ?")
    .get(id, owner.id) as Pick<Product, "id" | "image"> | undefined;

  if (!product) {
    redirect("/admin/products?error=That+product+could+not+be+found.");
  }

  await db.prepare("DELETE FROM products WHERE id = ? AND owner_id = ?").run(id, owner.id);
  if (product.image.startsWith("/uploads/")) {
    await deleteUploadedImage(product.image);
  }

  revalidatePath("/", "layout");
  redirect(
    `/admin/products?flash=${encodeURIComponent("Product deleted.")}`
  );
}

export async function toggleProductAction(formData: FormData): Promise<void> {
  const owner = await requireAdmin();

  const id = Number(formData.get("id"));
  if (!Number.isInteger(id) || id <= 0) {
    redirect("/admin/products?error=That+product+could+not+be+found.");
  }

  const db = getDb();
  const product = await db
    .prepare("SELECT id, published FROM products WHERE id = ? AND owner_id = ?")
    .get(id, owner.id) as Pick<Product, "id" | "published"> | undefined;

  if (!product) {
    redirect("/admin/products?error=That+product+could+not+be+found.");
  }

  const nextPublished = product.published ? 0 : 1;
  await db.prepare(
    "UPDATE products SET published = ?, updated_at = ? WHERE id = ? AND owner_id = ?"
  ).run(nextPublished, new Date().toISOString(), id, owner.id);

  revalidatePath("/", "layout");
  redirect(
    `/admin/products?flash=${encodeURIComponent(
      nextPublished ? "Product is now live." : "Product moved to draft."
    )}`
  );
}
