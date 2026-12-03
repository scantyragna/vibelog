import { DatabaseSync } from "node:sqlite";

const db = new DatabaseSync("data/catalogue.db");

db.exec(`
CREATE TABLE IF NOT EXISTS invoices (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  owner_id INTEGER NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
  order_id INTEGER NOT NULL UNIQUE REFERENCES orders(id) ON DELETE CASCADE,
  invoice_number TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'draft',
  subtotal_cents INTEGER NOT NULL,
  shipping_cents INTEGER NOT NULL,
  total_cents INTEGER NOT NULL,
  issued_at TEXT NOT NULL DEFAULT '',
  paid_at TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_invoices_owner ON invoices(owner_id);
`);

const table = db.prepare(
  "SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'invoices'"
).get();
const count = db.prepare("SELECT COUNT(*) AS count FROM invoices").get();

console.log(JSON.stringify({
  invoicesTable: Boolean(table),
  invoiceCount: Number(count.count),
}, null, 2));
