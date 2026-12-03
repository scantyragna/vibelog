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

  const order = getOrderById(id, owner.id);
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

  const db = getDb();
  const now = new Date().toISOString();
  const items = getOrderItems(id);
  const restocking = status === "cancelled" && order.status !== "cancelled";

  try {
    db.exec("BEGIN IMMEDIATE");

    const confirming = status === "confirmed" && order.status === "pending";

    if (restocking) {
      const restock = db.prepare(
        "UPDATE products SET stock = stock + ?, updated_at = ? WHERE id = ? AND owner_id = ?"
      );
      for (const item of items) {
        if (item.product_id) {
          restock.run(item.quantity, now, item.product_id, owner.id);
        }
      }
    }

    if (confirming) {
      const decrement = db.prepare(
        "UPDATE products SET stock = stock - ?, updated_at = ? WHERE id = ? AND owner_id = ?"
      );
      for (const item of items) {
        if (item.product_id) {
          decrement.run(item.quantity, now, item.product_id, owner.id);
        }
      }

      const existingInvoice = db
        .prepare("SELECT id FROM invoices WHERE order_id = ? AND owner_id = ?")
        .get(id, owner.id);
      if (!existingInvoice) {
        const invoiceNumber = `INV-${order.order_number}`;
        db.prepare(`INSERT INTO invoices
          (owner_id, order_id, invoice_number, status, subtotal_cents, shipping_cents, total_cents, issued_at, created_at)
          VALUES (?, ?, ?, 'issued', ?, ?, ?, ?, ?)`).run(
            owner.id,
            id,
            invoiceNumber,
            order.subtotal_cents,
            order.shipping_cents,
            order.total_cents,
            now,
            now
          );
      } else {
        db.prepare("UPDATE invoices SET status = 'issued', issued_at = ? WHERE order_id = ? AND owner_id = ?")
          .run(now, id, owner.id);
      }
    }

    db.prepare(
      `UPDATE orders SET status = ?, admin_note = ?, restocked = ?, updated_at = ?
       WHERE id = ? AND owner_id = ?`
    ).run(
      status,
      adminNote,
      restocking || order.restocked ? 1 : 0,
      now,
      id,
      owner.id
    );

    if (status !== order.status) {
      db.prepare(
        "INSERT INTO order_events (order_id, message, created_at) VALUES (?, ?, ?)"
      ).run(
        id,
        restocking
          ? "Order cancelled — stock restored"
          : status === "confirmed" && order.status === "pending"
            ? `Purchase confirmed — invoice ${order.order_number} issued`
            : `Status changed from ${orderStatusLabel(order.status)} to ${orderStatusLabel(status)}`,
        now
      );
    }

    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    console.error("Failed to update order:", error);
    redirect(`/admin/orders/${id}?error=The+order+could+not+be+updated.`);
  }

  revalidatePath("/", "layout");
  redirect(
    `/admin/orders/${id}?flash=${encodeURIComponent("Order updated.")}`
  );
}
