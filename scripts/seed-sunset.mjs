import { DatabaseSync } from "node:sqlite";

const db = new DatabaseSync("data/catalogue.db");
const owner = db.prepare("SELECT id FROM admin_users WHERE email = ?").get("sunset@example.test");
if (!owner) throw new Error("Sunset Spice Kitchen account was not found.");

const ownerId = Number(owner.id);
const now = new Date().toISOString();
const categoryRows = [
  ["Meals", "meals", "Family meals and party food", 1],
  ["Spice Blends", "spice-blends", "Seasonings and kitchen staples", 2],
  ["Gift Boxes", "gift-boxes", "Ready-to-gift local selections", 3],
];
const categoryIds = new Map();

for (const [name, slug, description, sortOrder] of categoryRows) {
  let category = db.prepare("SELECT id FROM categories WHERE owner_id = ? AND slug = ?").get(ownerId, slug);
  if (!category) {
    const result = db.prepare(
      "INSERT INTO categories(owner_id, name, slug, description, sort_order, created_at) VALUES (?, ?, ?, ?, ?, ?)"
    ).run(ownerId, name, slug, description, sortOrder, now);
    category = { id: Number(result.lastInsertRowid) };
  }
  categoryIds.set(slug, Number(category.id));
}

const productRows = [
  ["Family Jollof Meal", "family-jollof-meal", "Smoky jollof rice with chicken and fresh salad.", 6500, "Family meal", "Made fresh", "meals", 1],
  ["Office Party Platter", "office-party-platter", "A colourful platter for meetings and team gatherings.", 18500, "Party platter", "24 hour notice", "meals", 1],
  ["Sunset Pepper Blend", "sunset-pepper-blend", "House pepper blend packed for everyday cooking.", 2800, "300g jar", "In stock", "spice-blends", 0],
  ["Local Spice Gift Box", "local-spice-gift-box", "A boxed set of our favourite local seasonings.", 5200, "Gift box", "Gift-ready", "gift-boxes", 1],
  ["Family Sunday Box", "family-sunday-box", "Rice, chicken and sides packed for a relaxed Sunday meal.", 9200, "Family box", "Made fresh", "meals", 1],
];

let added = 0;
for (const [name, slug, description, priceCents, unitLabel, turnaround, categorySlug, featured] of productRows) {
  const existing = db.prepare("SELECT id FROM products WHERE owner_id = ? AND slug = ?").get(ownerId, slug);
  if (existing) continue;
  db.prepare(`INSERT INTO products
    (owner_id, category_id, name, slug, description, price_cents, compare_at_cents,
     sku, stock, image, unit_label, turnaround, made_to_order, featured, published, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, NULL, '', 30, '', ?, ?, 1, ?, 1, ?, ?)`).run(
      ownerId,
      categoryIds.get(categorySlug),
      name,
      slug,
      description,
      priceCents,
      unitLabel,
      turnaround,
      featured,
      now,
      now
    );
  added += 1;
}

console.log(JSON.stringify({
  ownerId,
  categories: db.prepare("SELECT COUNT(*) AS count FROM categories WHERE owner_id = ?").get(ownerId).count,
  products: db.prepare("SELECT COUNT(*) AS count FROM products WHERE owner_id = ?").get(ownerId).count,
  added,
}, null, 2));
