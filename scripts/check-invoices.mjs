import { DatabaseSync } from "node:sqlite";

const db = new DatabaseSync("data/catalogue.db");
const table = db.prepare(
  "SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'invoices'"
).get();
const count = db.prepare("SELECT COUNT(*) AS count FROM invoices").get();

console.log(JSON.stringify({
  invoicesTable: Boolean(table),
  invoiceCount: Number(count.count),
}, null, 2));
