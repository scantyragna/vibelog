import { cookies } from "next/headers";
import { getDb, toPlainRow } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import type { Cart, CartLine, ProductWithCategory } from "@/lib/types";

const CART_COOKIE = "ao_cart";
const MAX_LINES = 40;
const MAX_QUANTITY = 99;

function secureCookies(): boolean {
  const runtime = globalThis as typeof globalThis & {
    process?: { env?: Record<string, string | undefined> };
  };
  const env = runtime.process?.env;
  return env?.NODE_ENV === "production" || env?.COOKIE_SECURE === "1";
}

export async function readCartCookie(): Promise<Record<string, number>> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(CART_COOKIE)?.value;
  if (!raw) return {};

  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {};
    }

    const cart: Record<string, number> = {};
    let count = 0;

    for (const [key, value] of Object.entries(parsed)) {
      if (count >= MAX_LINES) break;
      const id = Number(key);
      const quantity = Number(value);

      if (
        Number.isInteger(id) &&
        id > 0 &&
        Number.isInteger(quantity) &&
        quantity > 0
      ) {
        cart[String(id)] = Math.min(quantity, MAX_QUANTITY);
        count += 1;
      }
    }

    return cart;
  } catch {
    return {};
  }
}

export async function writeCartCookie(cart: Record<string, number>): Promise<void> {
  const cookieStore = await cookies();
  const cleaned: Record<string, number> = {};

  for (const [id, quantity] of Object.entries(cart)) {
    if (quantity > 0) cleaned[id] = Math.min(quantity, MAX_QUANTITY);
  }

  if (Object.keys(cleaned).length === 0) {
    cookieStore.set(CART_COOKIE, "", {
      httpOnly: true,
      sameSite: "lax",
      secure: secureCookies(),
      path: "/",
      maxAge: 0,
    });
    return;
  }

  cookieStore.set(CART_COOKIE, JSON.stringify(cleaned), {
    httpOnly: true,
    sameSite: "lax",
    secure: secureCookies(),
    path: "/",
    maxAge: 30 * 24 * 60 * 60,
  });
}

export async function clearCartCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(CART_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: secureCookies(),
    path: "/",
    maxAge: 0,
  });
}

export async function removeCartItems(productIds: number[]): Promise<void> {
  const cart = await readCartCookie();
  for (const productId of productIds) {
    delete cart[String(productId)];
  }
  await writeCartCookie(cart);
}

export async function getCart(): Promise<Cart> {
  const cart = await readCartCookie();
  const settings = await getSettings();
  const db = getDb();

  const statement = db.prepare(
    `SELECT p.*, c.name AS category_name, c.slug AS category_slug
     FROM products p
     LEFT JOIN categories c ON c.id = p.category_id
     WHERE p.id = ? AND p.published = 1`
  );

  const lines: CartLine[] = [];

  for (const [id, quantity] of Object.entries(cart)) {
    const product = toPlainRow(
      await statement.get(Number(id)) as ProductWithCategory | undefined
    );

    if (!product) continue;

    const available = Math.max(0, Number(product.stock));
    if (available === 0) continue;

    const safeQuantity = Math.min(quantity, available);
    lines.push({
      product,
      quantity: safeQuantity,
      line_total_cents: product.price_cents * safeQuantity,
    });
  }

  const subtotalCents = lines.reduce(
    (total, line) => total + line.line_total_cents,
    0
  );
  const itemCount = lines.reduce((total, line) => total + line.quantity, 0);
  const threshold = Number(settings.free_shipping_threshold_cents);
  const unlocked = threshold > 0 && subtotalCents >= threshold;
  const shippingCents =
    lines.length === 0 || unlocked
      ? 0
      : Math.max(0, Number(settings.shipping_fee_cents));

  return {
    lines,
    item_count: itemCount,
    subtotal_cents: subtotalCents,
    shipping_cents: shippingCents,
    total_cents: subtotalCents + shippingCents,
    free_shipping_remaining_cents:
      threshold > 0 ? Math.max(0, threshold - subtotalCents) : 0,
    free_shipping_unlocked: unlocked,
  };
}
