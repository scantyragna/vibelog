"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import {
  readCartCookie,
  writeCartCookie,
} from "@/lib/cart";
import { safeRedirectPath, withQuery } from "@/lib/utils";

const MAX_QUANTITY = 99;

type CartProduct = {
  id: number;
  name: string;
  stock: number;
  published: number;
};

function quantityFrom(formData: FormData, fallback = 1): number {
  const raw = Number(formData.get("quantity"));
  if (!Number.isFinite(raw)) return fallback;
  return Math.max(1, Math.min(MAX_QUANTITY, Math.floor(raw)));
}

export async function addToCartAction(formData: FormData): Promise<void> {
  const productId = Number(formData.get("product_id"));
  const quantity = quantityFrom(formData);
  const redirectTo = safeRedirectPath(
    String(formData.get("redirect_to") ?? "/cart"),
    "/cart"
  );

  if (!Number.isInteger(productId) || productId <= 0) {
    redirect(withQuery(redirectTo, { error: "That product could not be found." }));
  }

  const product = await getDb()
    .prepare("SELECT id, name, stock, published FROM products WHERE id = ?")
    .get(productId) as CartProduct | undefined;

  if (!product || !product.published) {
    redirect(
      withQuery(redirectTo, {
        error: "That product is no longer available.",
      })
    );
  }

  if (product.stock <= 0) {
    redirect(
      withQuery(redirectTo, {
        error: `${product.name} is currently out of stock.`,
      })
    );
  }

  const cart = await readCartCookie();
  const current = cart[String(productId)] ?? 0;

  if (current >= product.stock) {
    redirect(
      withQuery(redirectTo, {
        error: `Only ${product.stock} of ${product.name} are available.`,
      })
    );
  }

  cart[String(productId)] = Math.min(current + quantity, product.stock);
  await writeCartCookie(cart);

  revalidatePath("/", "layout");
  redirect(withQuery(redirectTo, { added: "1" }));
}

export async function updateCartAction(formData: FormData): Promise<void> {
  const productId = Number(formData.get("product_id"));
  const remove = String(formData.get("remove") ?? "") === "1";
  const redirectTo = safeRedirectPath(
    String(formData.get("redirect_to") ?? "/cart"),
    "/cart"
  );

  if (!Number.isInteger(productId) || productId <= 0) {
    redirect(redirectTo);
  }

  const cart = await readCartCookie();
  const key = String(productId);

  if (remove) {
    delete cart[key];
    await writeCartCookie(cart);
    revalidatePath("/", "layout");
    redirect(redirectTo);
  }

  const quantity = quantityFrom(formData, cart[key] ?? 1);
  const product = await getDb()
    .prepare("SELECT id, name, stock, published FROM products WHERE id = ?")
    .get(productId) as CartProduct | undefined;

  if (!product || !product.published || product.stock <= 0) {
    delete cart[key];
    await writeCartCookie(cart);
    revalidatePath("/", "layout");
    redirect(
      withQuery(redirectTo, {
        error: "An item was removed because it is no longer available.",
      })
    );
  }

  if (quantity > product.stock) {
    cart[key] = product.stock;
    await writeCartCookie(cart);
    revalidatePath("/", "layout");
    redirect(
      withQuery(redirectTo, {
        error: `Only ${product.stock} of ${product.name} are available.`,
      })
    );
  }

  cart[key] = quantity;
  await writeCartCookie(cart);

  revalidatePath("/", "layout");
  redirect(redirectTo);
}
