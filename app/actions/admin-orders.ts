"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import {
  getOrderById,
  getOrderItems,
  isOrderStatus,
} from "@/lib/orders";
import { orderStatusLabel } from "@/lib/utils";

export async function updateOrderAction(formData: FormData): Promise<void> {
  const owner = await requireAdmin();

  const id = Number(formData.get("id"));
  const status = String(formData.get("status") ?? "");
  const adminNote = String(formData.get("admin_note") ?? "").trim();

  if (!Number.isInteger(id) || id <= 0) {
    redirect("/admin/orders?error=That+order+could+not+be+found.");
  }

  const order = await getOrderById(id, owner.id);
  if (!order) {
    redirect("/admin/orders?error=That+order+could+not+be+found.");
  }

  if (!isOrderStatus(status)) {
    redirect(`/admin/orders/${id}?error=Choose+a+valid+order+status.`);
  }

  if (adminNote.length > 2000) {
    redirect(
      `/admin/orders/${id}?error=${encodeURIComponent(
        "Keep the internal note under 2,000 characters."
      )}`
    );
  }

  if (order.status === "cancelled" && status !== "cancelled") {
    redirect(
      `/admin/orders/${id}?error=${encodeURIComponent(
        "Cancelled orders cannot be reopened."
      )}`
    );
  }

  const now = new Date().toISOString();

  try {
    await getDb().transaction(async (tx) => {
      const currentOrder = await tx.prepare(
        "SELECT * FROM orders WHERE id = ? AND owner_id = ? FOR UPDATE"
      ).get(id, owner.id) as typeof order;
      if (!currentOrder) throw new Error("Order was removed before the update.");
      if (currentOrder.status === "cancelled" && status !== "cancelled") {
        throw new Error("Cancelled orders cannot be reopened.");
      }

      const items = await tx.prepare(
        "SELECT * FROM order_items WHERE order_id = ? ORDER BY id ASC"
      ).all(id);
      const shouldRestock = status === "cancelled" && currentOrder.status !== "cancelled";
      const confirming = status === "confirmed" && currentOrder.status === "pending";

      if (shouldRestock) {
        for (const item of items) {
          if (item.product_id) {
            await tx.prepare(
              "UPDATE products SET stock = stock + ?, updated_at = ? WHERE id = ? AND owner_id = ?"
            ).run(item.quantity, now, item.product_id, owner.id);
          }
        }
      }

      if (confirming) {
        for (const item of items) {
          if (item.product_id) {
            await tx.prepare(
              "UPDATE products SET stock = stock - ?, updated_at = ? WHERE id = ? AND owner_id = ?"
            ).run(item.quantity, now, item.product_id, owner.id);
          }
        }

        const existingInvoice = await tx
          .prepare("SELECT id FROM invoices WHERE order_id = ? AND owner_id = ?")
          .get(id, owner.id);
        if (!existingInvoice) {
          const invoiceNumber = `INV-${currentOrder.order_number}`;
          await tx.prepare(`INSERT INTO invoices
          (owner_id, order_id, invoice_number, status, subtotal_cents, shipping_cents, total_cents, issued_at, created_at)
          VALUES (?, ?, ?, 'issued', ?, ?, ?, ?, ?)`).run(
            owner.id, id, invoiceNumber, currentOrder.subtotal_cents,
            currentOrder.shipping_cents, currentOrder.total_cents, now, now
          );
        } else {
          await tx.prepare("UPDATE invoices SET status = 'issued', issued_at = ? WHERE order_id = ? AND owner_id = ?")
            .run(now, id, owner.id);
        }
      }

      await tx.prepare(
        `UPDATE orders SET status = ?, admin_note = ?, restocked = ?, updated_at = ?
         WHERE id = ? AND owner_id = ?`
      ).run(
        status, adminNote, shouldRestock || currentOrder.restocked ? 1 : 0,
        now, id, owner.id
      );

      if (status !== currentOrder.status) {
        await tx.prepare(
          "INSERT INTO order_events (order_id, message, created_at) VALUES (?, ?, ?)"
        ).run(
          id,
          shouldRestock
            ? "Order cancelled — stock restored"
            : confirming
              ? `Purchase confirmed — invoice ${currentOrder.order_number} issued`
              : `Status changed from ${orderStatusLabel(currentOrder.status)} to ${orderStatusLabel(status)}`,
          now
        );
      }

    });
  } catch (error) {
    console.error("Failed to update order:", error);
    redirect(`/admin/orders/${id}?error=The+order+could+not+be+updated.`);
  }

  revalidatePath("/", "layout");
  redirect(
    `/admin/orders/${id}?flash=${encodeURIComponent("Order updated.")}`
  );
}
