import { getDb, toPlainRow, toPlainRows } from "@/lib/db";
import type {
  AdminDashboardStats,
  InquiryWithContext,
  Order,
  OrderEvent,
  OrderItem,
  OrderStatus,
  ProductWithCategory,
} from "@/lib/types";

export const ORDER_STATUSES: OrderStatus[] = [
  "pending",
  "confirmed",
  "in_production",
  "ready",
  "shipped",
  "delivered",
  "cancelled",
];

export const OPEN_ORDER_STATUSES: OrderStatus[] = [
  "pending",
  "confirmed",
  "in_production",
  "ready",
];

export function isOrderStatus(value: string): value is OrderStatus {
  return (ORDER_STATUSES as string[]).includes(value);
}

const ORDER_NUMBER_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function generateOrderNumber(): string {
  const db = getDb();
  const exists = db.prepare(
    "SELECT 1 AS found FROM orders WHERE order_number = ?"
  );

  for (let attempt = 0; attempt < 25; attempt += 1) {
    let suffix = "";
    for (let i = 0; i < 6; i += 1) {
      suffix +=
        ORDER_NUMBER_ALPHABET[
          Math.floor(Math.random() * ORDER_NUMBER_ALPHABET.length)
        ];
    }

    const number = `IP-${suffix}`;
    if (!exists.get(number)) return number;
  }

  return `IP-${Date.now().toString(36).toUpperCase()}`;
}

export function getOrderById(id: number, ownerId: number): Order | undefined {
  return toPlainRow(
    getDb().prepare("SELECT * FROM orders WHERE id = ? AND owner_id = ?").get(id, ownerId) as
      | Order
      | undefined
  );
}

export function getOrderByNumber(orderNumber: string): Order | undefined {
  return toPlainRow(
    getDb()
      .prepare("SELECT * FROM orders WHERE order_number = ? COLLATE NOCASE")
      .get(orderNumber) as Order | undefined
  );
}

export function getOrderByAccess(
  orderNumber: string,
  token: string
): Order | undefined {
  if (!token) return undefined;

  return toPlainRow(
    getDb()
      .prepare(
        "SELECT * FROM orders WHERE order_number = ? COLLATE NOCASE AND access_token = ?"
      )
      .get(orderNumber, token) as Order | undefined
  );
}

export function getOrderByLookup(
  orderNumber: string,
  email: string
): Order | undefined {
  return toPlainRow(
    getDb()
      .prepare(
        "SELECT * FROM orders WHERE order_number = ? COLLATE NOCASE AND email = ? COLLATE NOCASE"
      )
      .get(orderNumber.trim(), email.trim()) as Order | undefined
  );
}

export function getInvoiceByOrderId(orderId: number): {
  invoice_number: string;
  status: "draft" | "issued" | "paid" | "cancelled";
  subtotal_cents: number;
  shipping_cents: number;
  total_cents: number;
  issued_at: string;
  paid_at: string;
} | undefined {
  return toPlainRow(
    getDb().prepare("SELECT * FROM invoices WHERE order_id = ?").get(orderId) as
      | {
          invoice_number: string;
          status: "draft" | "issued" | "paid" | "cancelled";
          subtotal_cents: number;
          shipping_cents: number;
          total_cents: number;
          issued_at: string;
          paid_at: string;
        }
      | undefined
  );
}

export function getOrderItems(orderId: number): OrderItem[] {
  return toPlainRows(
    getDb().prepare(
      "SELECT * FROM order_items WHERE order_id = ? ORDER BY id ASC"
    ).all(orderId) as unknown as OrderItem[]
  );
}

export function getOrderEvents(orderId: number): OrderEvent[] {
  return toPlainRows(
    getDb().prepare(
      "SELECT * FROM order_events WHERE order_id = ? ORDER BY id ASC"
    ).all(orderId) as unknown as OrderEvent[]
  );
}

export function getRecentOrders(ownerId: number, limit = 6): Order[] {
  return toPlainRows(
    getDb()
      .prepare("SELECT * FROM orders WHERE owner_id = ? ORDER BY created_at DESC LIMIT ?")
      .all(ownerId, limit) as unknown as Order[]
  );
}

export function getDashboardStats(ownerId: number): AdminDashboardStats {
  const db = getDb();

  const revenue = db
    .prepare(
      "SELECT COALESCE(SUM(total_cents), 0) AS total FROM orders WHERE owner_id = ? AND status != 'cancelled'"
    )
    .get(ownerId) as { total: number };

  const orderCount = db
    .prepare("SELECT COUNT(*) AS count FROM orders WHERE owner_id = ?")
    .get(ownerId) as { count: number };

  const openOrders = db
    .prepare(
      "SELECT COUNT(*) AS count FROM orders WHERE owner_id = ? AND status IN ('pending', 'confirmed', 'in_production', 'ready')"
    )
    .get(ownerId) as { count: number };

  const products = db
    .prepare(
      "SELECT COUNT(*) AS count, COALESCE(SUM(published), 0) AS published FROM products WHERE owner_id = ?"
    )
    .get(ownerId) as { count: number; published: number };

  const lowStock = db
    .prepare(
      "SELECT COUNT(*) AS count FROM products WHERE owner_id = ? AND published = 1 AND made_to_order = 0 AND stock <= 5"
    )
    .get(ownerId) as { count: number };

  const customers = db
    .prepare("SELECT COUNT(DISTINCT email) AS count FROM orders WHERE owner_id = ?")
    .get(ownerId) as { count: number };

  const inquiries = db
    .prepare("SELECT COUNT(*) AS count FROM inquiries WHERE owner_id = ?")
    .get(ownerId) as { count: number };

  const newInquiries = db
    .prepare("SELECT COUNT(*) AS count FROM inquiries WHERE owner_id = ? AND status = 'new'")
    .get(ownerId) as { count: number };

  return {
    revenueCents: Number(revenue.total),
    orderCount: Number(orderCount.count),
    openOrderCount: Number(openOrders.count),
    productCount: Number(products.count),
    publishedCount: Number(products.published),
    lowStockCount: Number(lowStock.count),
    customerCount: Number(customers.count),
    inquiryCount: Number(inquiries.count),
    newInquiryCount: Number(newInquiries.count),
  };
}

export function getRecentInquiries(ownerId: number, limit = 5): InquiryWithContext[] {
  return toPlainRows(
    getDb().prepare(
      `SELECT i.*, c.name AS category_name, c.slug AS category_slug,
              p.name AS product_name, p.slug AS product_slug
       FROM inquiries i
       LEFT JOIN categories c ON c.id = i.category_id
       LEFT JOIN products p ON p.id = i.product_id
       WHERE i.owner_id = ?
       ORDER BY i.created_at DESC
       LIMIT ?`
    ).all(ownerId, limit) as unknown as InquiryWithContext[]
  );
}

export function getLowStockProducts(ownerId: number, limit = 5): ProductWithCategory[] {
  return toPlainRows(
    getDb().prepare(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       WHERE p.owner_id = ? AND p.published = 1 AND p.made_to_order = 0 AND p.stock <= 5
       ORDER BY p.stock ASC, p.name ASC
       LIMIT ?`
    ).all(ownerId, limit) as unknown as ProductWithCategory[]
  );
}

export type DailySales = {
  day: string;
  label: string;
  totalCents: number;
};

export function getSalesLast7Days(ownerId: number): DailySales[] {
  const db = getDb();
  const now = new Date();
  const start = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) -
      6 * 24 * 60 * 60 * 1000
  );

  const rows = db
    .prepare(
      `SELECT substr(created_at, 1, 10) AS day, SUM(total_cents) AS total
       FROM orders
       WHERE owner_id = ? AND created_at >= ? AND status != 'cancelled'
       GROUP BY substr(created_at, 1, 10)`
    )
    .all(ownerId, start.toISOString()) as unknown as { day: string; total: number }[];

  const totals = new Map(rows.map((row) => [row.day, Number(row.total)]));
  const days: DailySales[] = [];

  for (let i = 0; i < 7; i += 1) {
    const date = new Date(start.getTime() + i * 24 * 60 * 60 * 1000);
    const day = date.toISOString().slice(0, 10);
    days.push({
      day,
      label: new Intl.DateTimeFormat("en-US", {
        weekday: "short",
        timeZone: "UTC",
      }).format(date),
      totalCents: totals.get(day) ?? 0,
    });
  }

  return days;
}
