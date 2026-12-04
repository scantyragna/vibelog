"use server";

import { randomBytes } from "node:crypto";
import { redirect } from "next/navigation";
import { clearCartCookie, getCart, removeCartItems } from "@/lib/cart";
import { getDb } from "@/lib/db";
import { generateOrderNumber } from "@/lib/orders";
import { getSettings } from "@/lib/settings";
import type { ActionState } from "@/lib/types";
import { isEmail } from "@/lib/utils";

class CheckoutError extends Error {}

type CurrentProduct = {
  id: number;
  name: string;
  image: string;
  price_cents: number;
  stock: number;
  published: number;
  owner_id: number;
};

export async function placeOrderAction(
  _previous: ActionState,
  formData: FormData
): Promise<ActionState> {
  const values: Record<string, string> = {
    customer_name: String(formData.get("customer_name") ?? "").trim(),
    email: String(formData.get("email") ?? "").trim(),
    phone: String(formData.get("phone") ?? "").trim(),
    address: String(formData.get("address") ?? "").trim(),
    city: String(formData.get("city") ?? "").trim(),
    region: String(formData.get("region") ?? "").trim(),
    postal_code: String(formData.get("postal_code") ?? "").trim(),
    country: String(formData.get("country") ?? "").trim(),
    notes: String(formData.get("notes") ?? "").trim(),
  };
  const storeSlug = String(formData.get("store_slug") ?? "").trim();

  const fieldErrors: Record<string, string> = {};

  if (values.customer_name.length < 2) {
    fieldErrors.customer_name = "Enter your full name.";
  } else if (values.customer_name.length > 120) {
    fieldErrors.customer_name = "Keep the name under 120 characters.";
  }

  if (!isEmail(values.email) || values.email.length > 200) {
    fieldErrors.email = "Enter a valid email address.";
  }

  if (values.phone.length > 40) {
    fieldErrors.phone = "Keep the phone number under 40 characters.";
  }

  if (values.address.length < 4) {
    fieldErrors.address = "Enter your street address.";
  } else if (values.address.length > 300) {
    fieldErrors.address = "Keep the address under 300 characters.";
  }

  if (!values.city) fieldErrors.city = "Enter your city.";
  if (values.city.length > 100) fieldErrors.city = "Keep the city under 100 characters.";

  if (values.region.length > 100) {
    fieldErrors.region = "Keep the region under 100 characters.";
  }

  if (!values.postal_code) {
    fieldErrors.postal_code = "Enter your postal code.";
  } else if (values.postal_code.length > 30) {
    fieldErrors.postal_code = "Keep the postal code under 30 characters.";
  }

  if (!values.country) fieldErrors.country = "Enter your country.";
  if (values.country.length > 100) {
    fieldErrors.country = "Keep the country under 100 characters.";
  }

  if (values.notes.length > 1000) {
    fieldErrors.notes = "Keep order notes under 1,000 characters.";
  }

  if (Object.keys(fieldErrors).length > 0) {
    return { fieldErrors, values };
  }

  const cart = await getCart();
  if (cart.lines.length === 0) {
    return {
      error: "Your bag is empty. Add something before checking out.",
      values,
    };
  }

  const db = getDb();
  const store = storeSlug
    ? await db.prepare(
        "SELECT owner_id FROM stores WHERE slug = ? AND onboarding_complete = 1"
      ).get(storeSlug) as { owner_id: number } | undefined
    : undefined;
  if (storeSlug && !store) {
    return { error: "This store is no longer available.", values };
  }
  const requestedOwnerId = store ? Number(store.owner_id) : null;
  const checkoutLines = requestedOwnerId
    ? cart.lines.filter(
        (line) => Number(line.product.owner_id) === requestedOwnerId
      )
    : cart.lines;
  if (checkoutLines.length === 0) {
    return {
      error: "Your bag has no available items from this store.",
      values,
    };
  }
  const now = new Date().toISOString();
  const orderNumber = await generateOrderNumber();
  const accessToken = randomBytes(24).toString("hex");
  const expectedOwnerId = requestedOwnerId ?? Number(checkoutLines[0].product.owner_id);
  if (!Number.isInteger(expectedOwnerId) || expectedOwnerId <= 0) {
    return { error: "This order could not be assigned to a store.", values };
  }
  const settings = await getSettings(expectedOwnerId);

  try {
    await db.transaction(async (tx) => {
      let orderOwnerId: number | null = null;
      const orderLines: {
        productId: number;
        name: string;
        image: string;
        unitPriceCents: number;
        quantity: number;
      }[] = [];

      for (const line of checkoutLines) {
        const current = await tx.prepare(
          "SELECT id, name, image, price_cents, stock, published, owner_id FROM products WHERE id = ? FOR UPDATE"
        ).get(line.product.id) as CurrentProduct | undefined;

        if (!current || !current.published) {
          throw new CheckoutError(
            `${line.product.name} is no longer available. Please remove it from your bag.`
          );
        }

        if (!current.owner_id) {
          throw new CheckoutError(`${current.name} is not assigned to a store.`);
        }
        if (requestedOwnerId !== null && current.owner_id !== requestedOwnerId) {
          throw new CheckoutError("Your bag contains an item from a different store.");
        }
        if (orderOwnerId !== null && orderOwnerId !== current.owner_id) {
          throw new CheckoutError("Your bag contains items from different stores. Please checkout one store at a time.");
        }
        orderOwnerId = current.owner_id;

        if (current.stock < line.quantity) {
          throw new CheckoutError(
            current.stock === 0
              ? `${current.name} just sold out. Please remove it from your bag.`
              : `Only ${current.stock} of ${current.name} remain. Please update your quantity.`
          );
        }

        orderLines.push({
          productId: current.id,
          name: current.name,
          image: current.image,
          unitPriceCents: current.price_cents,
          quantity: line.quantity,
        });
      }

      if (orderOwnerId !== expectedOwnerId) {
        throw new CheckoutError("Your bag contains items from a different store.");
      }

      const subtotalCents = orderLines.reduce(
        (total, line) => total + line.unitPriceCents * line.quantity,
        0
      );
      const threshold = Number(settings.free_shipping_threshold_cents);
      const freeShipping = threshold > 0 && subtotalCents >= threshold;
      const shippingCents = freeShipping
        ? 0
        : Math.max(0, Number(settings.shipping_fee_cents));
      const totalCents = subtotalCents + shippingCents;

      const order = await tx.prepare(
        `INSERT INTO orders (
          owner_id, order_number, access_token, customer_name, email, phone, address,
          city, region, postal_code, country, notes, subtotal_cents,
          shipping_cents, total_cents, status, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?)
        RETURNING id`
      ).get(
        orderOwnerId,
        orderNumber,
        accessToken,
        values.customer_name,
        values.email,
        values.phone,
        values.address,
        values.city,
        values.region,
        values.postal_code,
        values.country,
        values.notes,
        subtotalCents,
        shippingCents,
        totalCents,
        now,
        now
      ) as { id: number } | undefined;
      if (!order) throw new Error("Order insert did not return an ID.");
      const orderId = Number(order.id);

      for (const line of orderLines) {
        await tx.prepare(`INSERT INTO order_items (
          order_id, product_id, product_name, product_image,
          unit_price_cents, quantity
        ) VALUES (?, ?, ?, ?, ?, ?)`).run(
          orderId,
          line.productId,
          line.name,
          line.image,
          line.unitPriceCents,
          line.quantity
        );
      }

      await tx.prepare(
        "INSERT INTO order_events (order_id, message, created_at) VALUES (?, ?, ?)"
      ).run(orderId, "Order placed", now);
      return orderNumber;
    });
  } catch (error) {
    if (error instanceof CheckoutError) {
      return { error: error.message, values };
    }

    console.error("Checkout failed:", error);
    return {
      error:
        "Something went wrong while placing your order. Please try again in a moment.",
      values,
    };
  }

  if (storeSlug) {
    await removeCartItems(cart.lines
      .filter((line) => Number(line.product.owner_id) === Number(store?.owner_id))
      .map((line) => line.product.id));
  } else {
    await clearCartCookie();
  }
  redirect(`/order/${encodeURIComponent(orderNumber)}?token=${accessToken}`);
}
