import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";
import { hashPassword } from "@/lib/password";

const SCHEMA = `
CREATE TABLE IF NOT EXISTS settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  store_name TEXT NOT NULL,
  brand_tag TEXT NOT NULL DEFAULT 'Print & design studio',
  logo_image TEXT NOT NULL DEFAULT '',
  theme_primary TEXT NOT NULL DEFAULT '#35543f',
  theme_accent TEXT NOT NULL DEFAULT '#b06a48',
  business_type TEXT NOT NULL DEFAULT 'other',
  tagline TEXT NOT NULL,
  contact_email TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  whatsapp TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL DEFAULT '',
  instagram TEXT NOT NULL DEFAULT '',
  facebook TEXT NOT NULL DEFAULT '',
  tiktok TEXT NOT NULL DEFAULT '',
  business_hours TEXT NOT NULL DEFAULT '',
  currency TEXT NOT NULL DEFAULT 'GHS',
  shipping_fee_cents INTEGER NOT NULL DEFAULT 0,
  free_shipping_threshold_cents INTEGER NOT NULL DEFAULT 0,
  announcement TEXT NOT NULL DEFAULT '',
  hero_title TEXT NOT NULL DEFAULT '',
  hero_text TEXT NOT NULL DEFAULT '',
  about_text TEXT NOT NULL DEFAULT '',
  turnaround_note TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS admin_users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE,
  phone TEXT NOT NULL DEFAULT '',
  name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  store_slug TEXT NOT NULL DEFAULT '',
  onboarding_complete INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS stores (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  owner_id INTEGER NOT NULL UNIQUE REFERENCES admin_users(id) ON DELETE CASCADE,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  brand_tag TEXT NOT NULL DEFAULT '',
  logo_image TEXT NOT NULL DEFAULT '',
  gallery_images TEXT NOT NULL DEFAULT '[]',
  theme_primary TEXT NOT NULL DEFAULT '#35543f',
  theme_accent TEXT NOT NULL DEFAULT '#ef7358',
  business_type TEXT NOT NULL DEFAULT 'other',
  tagline TEXT NOT NULL DEFAULT '',
  hero_title TEXT NOT NULL DEFAULT '',
  hero_text TEXT NOT NULL DEFAULT '',
  about_text TEXT NOT NULL DEFAULT '',
  announcement TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  whatsapp TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL DEFAULT '',
  business_hours TEXT NOT NULL DEFAULT '',
  currency TEXT NOT NULL DEFAULT 'GHS',
  shipping_fee_cents INTEGER NOT NULL DEFAULT 0,
  free_shipping_threshold_cents INTEGER NOT NULL DEFAULT 0,
  turnaround_note TEXT NOT NULL DEFAULT '',
  section_order TEXT NOT NULL DEFAULT '["featured_products","about","contact"]',
  storefront_layout TEXT NOT NULL DEFAULT 'editorial',
  instagram TEXT NOT NULL DEFAULT '',
  facebook TEXT NOT NULL DEFAULT '',
  tiktok TEXT NOT NULL DEFAULT '',
  youtube TEXT NOT NULL DEFAULT '',
  linkedin TEXT NOT NULL DEFAULT '',
  onboarding_complete INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS schema_migrations (
  name TEXT PRIMARY KEY,
  applied_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS auth_rate_limits (
  bucket TEXT NOT NULL,
  subject_hash TEXT NOT NULL,
  attempts INTEGER NOT NULL,
  window_started_at INTEGER NOT NULL,
  PRIMARY KEY (bucket, subject_hash)
);

CREATE TABLE IF NOT EXISTS categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  owner_id INTEGER REFERENCES admin_users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  owner_id INTEGER REFERENCES admin_users(id) ON DELETE CASCADE,
  category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL DEFAULT '',
  price_cents INTEGER NOT NULL,
  compare_at_cents INTEGER,
  sku TEXT NOT NULL DEFAULT '',
  stock INTEGER NOT NULL DEFAULT 0,
  image TEXT NOT NULL DEFAULT '',
  unit_label TEXT NOT NULL DEFAULT '',
  turnaround TEXT NOT NULL DEFAULT '',
  made_to_order INTEGER NOT NULL DEFAULT 0,
  featured INTEGER NOT NULL DEFAULT 0,
  published INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  owner_id INTEGER REFERENCES admin_users(id) ON DELETE CASCADE,
  order_number TEXT NOT NULL UNIQUE,
  access_token TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL,
  city TEXT NOT NULL,
  region TEXT NOT NULL DEFAULT '',
  postal_code TEXT NOT NULL,
  country TEXT NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  subtotal_cents INTEGER NOT NULL,
  shipping_cents INTEGER NOT NULL,
  total_cents INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  admin_note TEXT NOT NULL DEFAULT '',
  restocked INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS order_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id INTEGER REFERENCES products(id) ON DELETE SET NULL,
  product_name TEXT NOT NULL,
  product_image TEXT NOT NULL DEFAULT '',
  unit_price_cents INTEGER NOT NULL,
  quantity INTEGER NOT NULL
);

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

CREATE TABLE IF NOT EXISTS order_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  message TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS inquiries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  owner_id INTEGER REFERENCES admin_users(id) ON DELETE CASCADE,
  reference TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  company TEXT NOT NULL DEFAULT '',
  category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
  product_id INTEGER REFERENCES products(id) ON DELETE SET NULL,
  quantity TEXT NOT NULL DEFAULT '',
  budget TEXT NOT NULL DEFAULT '',
  deadline TEXT NOT NULL DEFAULT '',
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'new',
  admin_note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_published ON products(published);
CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_order_events_order ON order_events(order_id);
CREATE INDEX IF NOT EXISTS idx_inquiries_created ON inquiries(created_at);
CREATE INDEX IF NOT EXISTS idx_inquiries_status ON inquiries(status);

CREATE TABLE IF NOT EXISTS ad_creatives (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  owner_id INTEGER NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
  platform TEXT NOT NULL,
  headline TEXT NOT NULL,
  body TEXT NOT NULL,
  call_to_action TEXT NOT NULL,
  hashtags TEXT NOT NULL DEFAULT '[]',
  image_url TEXT NOT NULL DEFAULT '',
  product_id INTEGER REFERENCES products(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'draft',
  scheduled_at TEXT NOT NULL DEFAULT '',
  published_at TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS ad_media (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  owner_id INTEGER NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  media_type TEXT NOT NULL,
  path TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS social_connections (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  owner_id INTEGER NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
  platform TEXT NOT NULL,
  handle TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'disconnected',
  auto_post INTEGER NOT NULL DEFAULT 0,
  account_id TEXT NOT NULL DEFAULT '',
  oauth_state TEXT NOT NULL DEFAULT '',
  access_token_encrypted TEXT NOT NULL DEFAULT '',
  refresh_token_encrypted TEXT NOT NULL DEFAULT '',
  expires_at TEXT NOT NULL DEFAULT '',
  connected_at TEXT NOT NULL DEFAULT '',
  UNIQUE(owner_id, platform)
);

CREATE INDEX IF NOT EXISTS idx_ad_creatives_created ON ad_creatives(created_at);
CREATE INDEX IF NOT EXISTS idx_ad_creatives_status ON ad_creatives(status);
CREATE INDEX IF NOT EXISTS idx_invoices_owner ON invoices(owner_id);
`;

const globalForDb = globalThis as unknown as {
  __inkAndPressDb?: DatabaseSync;
};

export function toPlainRow<T>(row: T | null | undefined): T | undefined {
  if (row == null) return undefined;
  return { ...(row as object) } as T;
}

export function toPlainRows<T>(rows: readonly T[]): T[] {
  return rows.map((row) => ({ ...(row as object) }) as T);
}

export function getDb(): DatabaseSync {
  if (globalForDb.__inkAndPressDb) return globalForDb.__inkAndPressDb;

  const configured = process.env.DATABASE_PATH || "data/catalogue.db";
  const file = path.isAbsolute(configured)
    ? configured
    : path.join(process.cwd(), configured);

  fs.mkdirSync(path.dirname(file), { recursive: true });

  const db = new DatabaseSync(file);
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA foreign_keys = ON;");
  db.exec("PRAGMA busy_timeout = 5000;");
  db.exec(SCHEMA);

  migrateDatabase(db);
  seedDatabase(db);

  globalForDb.__inkAndPressDb = db;
  return db;
}

function tableColumns(db: DatabaseSync, table: string): string[] {
  const rows = db.prepare(`PRAGMA table_info(${table})`).all() as unknown as {
    name: string;
  }[];
  return rows.map((row) => row.name);
}

function addColumn(
  db: DatabaseSync,
  table: string,
  column: string,
  definition: string
): void {
  if (!tableColumns(db, table).includes(column)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
}

function migrateSocialConnections(db: DatabaseSync, fallbackOwnerId?: number): void {
  const migration = "tenant_social_connections";
  if (db.prepare("SELECT 1 FROM schema_migrations WHERE name = ?").get(migration)) {
    return;
  }

  const rows = db.prepare(
    `SELECT id, owner_id, platform, handle, status, auto_post, account_id, oauth_state,
            access_token_encrypted, refresh_token_encrypted, expires_at, connected_at
     FROM social_connections`
  ).all() as Array<{
    id: number;
    owner_id: number | null;
    platform: string;
    handle: string;
    status: string;
    auto_post: number;
    account_id: string;
    oauth_state: string;
    access_token_encrypted: string;
    refresh_token_encrypted: string;
    expires_at: string;
    connected_at: string;
  }>;

  if (rows.length > 0 && !fallbackOwnerId) {
    throw new Error("Social connections exist without an owner; assign them before migrating.");
  }

  db.exec("PRAGMA foreign_keys = OFF");
  db.exec("BEGIN");
  try {
    db.exec(`CREATE TABLE social_connections_new (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      owner_id INTEGER NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
      platform TEXT NOT NULL,
      handle TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'disconnected',
      auto_post INTEGER NOT NULL DEFAULT 0,
      account_id TEXT NOT NULL DEFAULT '',
      oauth_state TEXT NOT NULL DEFAULT '',
      access_token_encrypted TEXT NOT NULL DEFAULT '',
      refresh_token_encrypted TEXT NOT NULL DEFAULT '',
      expires_at TEXT NOT NULL DEFAULT '',
      connected_at TEXT NOT NULL DEFAULT '',
      UNIQUE(owner_id, platform)
    )`);
    const insert = db.prepare(
      `INSERT INTO social_connections_new
        (id, owner_id, platform, handle, status, auto_post, account_id, oauth_state,
         access_token_encrypted, refresh_token_encrypted, expires_at, connected_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    for (const row of rows) {
      const ownerId = row.owner_id ?? fallbackOwnerId;
      if (typeof ownerId !== "number") {
        throw new Error("A social connection is missing its owner.");
      }
      insert.run(
        row.id,
        ownerId,
        row.platform,
        row.handle,
        row.status,
        row.auto_post,
        row.account_id,
        row.oauth_state,
        row.access_token_encrypted,
        row.refresh_token_encrypted,
        row.expires_at,
        row.connected_at
      );
    }
    db.exec("DROP TABLE social_connections; ALTER TABLE social_connections_new RENAME TO social_connections;");
    db.prepare("INSERT INTO schema_migrations (name) VALUES (?)").run(migration);
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  } finally {
    db.exec("PRAGMA foreign_keys = ON");
  }
}

/**
 * Keeps databases created by earlier versions of the platform usable.
 */
function migrateDatabase(db: DatabaseSync): void {
  const cediMigration = "default_ghanaian_currency";
  const cediMigrationApplied = db
    .prepare("SELECT name FROM schema_migrations WHERE name = ?")
    .get(cediMigration);
  if (!cediMigrationApplied) {
    db.prepare("UPDATE settings SET currency = 'GHS' WHERE id = 1 AND currency = 'USD'").run();
    db.prepare("INSERT INTO schema_migrations (name) VALUES (?)").run(cediMigration);
  }

  const cediAnnouncementMigration = "ghanaian_announcement_currency";
  const cediAnnouncementMigrationApplied = db
    .prepare("SELECT name FROM schema_migrations WHERE name = ?")
    .get(cediAnnouncementMigration);
  if (!cediAnnouncementMigrationApplied) {
    db.prepare(
      `UPDATE settings
       SET announcement = 'Free delivery over GH₵150 · Trade pricing available'
       WHERE id = 1 AND announcement = 'Free delivery over $150 · Trade pricing available'`
    ).run();
    db.prepare("INSERT INTO schema_migrations (name) VALUES (?)").run(
      cediAnnouncementMigration
    );
  }

  addColumn(db, "settings", "brand_tag", "TEXT NOT NULL DEFAULT 'Print & design studio'");
  addColumn(db, "settings", "logo_image", "TEXT NOT NULL DEFAULT ''");
  addColumn(db, "settings", "theme_primary", "TEXT NOT NULL DEFAULT '#35543f'");
  addColumn(db, "settings", "theme_accent", "TEXT NOT NULL DEFAULT '#b06a48'");
  addColumn(db, "settings", "business_type", "TEXT NOT NULL DEFAULT 'other'");
  addColumn(db, "settings", "phone", "TEXT NOT NULL DEFAULT ''");
  addColumn(db, "settings", "whatsapp", "TEXT NOT NULL DEFAULT ''");
  addColumn(db, "settings", "address", "TEXT NOT NULL DEFAULT ''");
  addColumn(db, "settings", "instagram", "TEXT NOT NULL DEFAULT ''");
  addColumn(db, "settings", "facebook", "TEXT NOT NULL DEFAULT ''");
  addColumn(db, "settings", "tiktok", "TEXT NOT NULL DEFAULT ''");
  addColumn(db, "settings", "business_hours", "TEXT NOT NULL DEFAULT ''");
  addColumn(db, "settings", "turnaround_note", "TEXT NOT NULL DEFAULT ''");
  addColumn(db, "admin_users", "phone", "TEXT NOT NULL DEFAULT ''");
  addColumn(db, "stores", "gallery_images", "TEXT NOT NULL DEFAULT '[]'");
  addColumn(db, "stores", "logo_image", "TEXT NOT NULL DEFAULT ''");
  addColumn(db, "stores", "section_order", `TEXT NOT NULL DEFAULT '["featured_products","about","contact"]'`);
  addColumn(db, "stores", "storefront_layout", "TEXT NOT NULL DEFAULT 'editorial'");
  addColumn(db, "stores", "business_hours", "TEXT NOT NULL DEFAULT ''");
  addColumn(db, "stores", "currency", "TEXT NOT NULL DEFAULT 'GHS'");
  addColumn(db, "stores", "shipping_fee_cents", "INTEGER NOT NULL DEFAULT 0");
  addColumn(db, "stores", "free_shipping_threshold_cents", "INTEGER NOT NULL DEFAULT 0");
  addColumn(db, "stores", "turnaround_note", "TEXT NOT NULL DEFAULT ''");
  addColumn(db, "admin_users", "store_slug", "TEXT NOT NULL DEFAULT ''");
  addColumn(db, "admin_users", "onboarding_complete", "INTEGER NOT NULL DEFAULT 0");
  addColumn(db, "stores", "logo_image", "TEXT NOT NULL DEFAULT ''");
  addColumn(db, "stores", "gallery_images", "TEXT NOT NULL DEFAULT '[]'");

  addColumn(db, "products", "unit_label", "TEXT NOT NULL DEFAULT ''");
  addColumn(db, "products", "turnaround", "TEXT NOT NULL DEFAULT ''");
  addColumn(db, "products", "made_to_order", "INTEGER NOT NULL DEFAULT 0");
  addColumn(db, "products", "owner_id", "INTEGER REFERENCES admin_users(id) ON DELETE CASCADE");
  addColumn(db, "categories", "owner_id", "INTEGER REFERENCES admin_users(id) ON DELETE CASCADE");
  addColumn(db, "orders", "owner_id", "INTEGER REFERENCES admin_users(id) ON DELETE CASCADE");
  addColumn(db, "inquiries", "owner_id", "INTEGER REFERENCES admin_users(id) ON DELETE CASCADE");
  addColumn(db, "ad_creatives", "owner_id", "INTEGER REFERENCES admin_users(id) ON DELETE CASCADE");
  addColumn(db, "ad_media", "owner_id", "INTEGER REFERENCES admin_users(id) ON DELETE CASCADE");
  addColumn(db, "social_connections", "owner_id", "INTEGER REFERENCES admin_users(id) ON DELETE CASCADE");

  const demoOwner = db.prepare("SELECT id FROM admin_users ORDER BY id ASC LIMIT 1").get() as
    | { id: number }
    | undefined;
  if (demoOwner) {
    db.prepare("UPDATE products SET owner_id = ? WHERE owner_id IS NULL").run(demoOwner.id);
    db.prepare("UPDATE categories SET owner_id = ? WHERE owner_id IS NULL").run(demoOwner.id);
    db.prepare("UPDATE orders SET owner_id = ? WHERE owner_id IS NULL").run(demoOwner.id);
    db.prepare("UPDATE inquiries SET owner_id = ? WHERE owner_id IS NULL").run(demoOwner.id);
    db.prepare("UPDATE ad_creatives SET owner_id = ? WHERE owner_id IS NULL").run(demoOwner.id);
    db.prepare("UPDATE ad_media SET owner_id = ? WHERE owner_id IS NULL").run(demoOwner.id);
  }

  migrateSocialConnections(db, demoOwner?.id);
}

function seedDatabase(db: DatabaseSync): void {
  const existing = db
    .prepare("SELECT COUNT(*) AS count FROM settings")
    .get() as { count: number };

  if (Number(existing.count) > 0) {
    if (process.env.NODE_ENV === "production") {
      const demoOwner = db.prepare(
        "SELECT id FROM admin_users WHERE email IN ('admin@inkandpress.test', 'admin@asteroak.test')"
      ).get();
      if (demoOwner) {
        throw new Error(
          "A development demo account is present in the production database. Replace it with a production account before starting."
        );
      }
    }
    return;
  }

  if (
    process.env.NODE_ENV !== "development" ||
    process.env.SEED_DEMO_DATA !== "1"
  ) {
    db.prepare(
      `INSERT INTO settings (id, store_name, tagline, contact_email)
       VALUES (1, 'Vibelogue', '', '')`
    ).run();
    return;
  }

  const ownerEmail = process.env.OWNER_EMAIL?.trim().toLowerCase();
  const ownerPassword = process.env.OWNER_PASSWORD;
  const ownerName = process.env.OWNER_NAME || "Studio Owner";
  if (!ownerEmail || !ownerPassword || ownerPassword.length < 12) {
    throw new Error(
      "Set OWNER_EMAIL and an OWNER_PASSWORD of at least 12 characters before enabling local demo data."
    );
  }

  db.exec("BEGIN");
  try {
    db.prepare(
      `INSERT INTO settings (
        id, store_name, brand_tag, tagline, contact_email, phone, whatsapp,
        address, instagram, facebook, tiktok, business_hours, currency,
        shipping_fee_cents, free_shipping_threshold_cents, announcement,
        hero_title, hero_text, about_text, turnaround_note
      ) VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      "Ink & Press",
      "Print & design studio",
      "Print, design & signage for brands that stand out",
      "hello@inkandpress.test",
      "+1 (555) 014-2280",
      "+15550142280",
      "14 Foundry Lane, Studio 3, Portland, OR 97209",
      "@inkandpress",
      "inkandpress",
      "@inkandpress",
      "Mon–Fri · 9am–5pm",
      "GHS",
      900,
      15000,
      "Free delivery over GH₵150 · Trade pricing available",
      "Print that gets you noticed.",
      "DTF transfers, banners, business print and brand design — produced with care and turned around fast. Built for shops, teams and independent brands.",
      "Ink & Press began in a small shared studio with one heat press, a borrowed cutter and a belief that good print should feel considered from the first proof to the final box.\n\nToday we work with cafés, clothing labels, event teams and independent brands on DTF transfers, large-format banners, business print and identity work. Every job is checked by a human before it goes on press.\n\nWe keep runs flexible and turnaround honest. Whether you need ten shirts for a launch or a full signage set for a weekend event, you will know what is happening and when.",
      "Most print work is ready in 2–5 business days. Need it sooner? Ask about our rush service."
    );

    const ownerResult = db.prepare(
      `INSERT INTO admin_users (email, name, password_hash)
       VALUES (?, ?, ?)`
    ).run(ownerEmail, ownerName, hashPassword(ownerPassword));
    const ownerId = Number(ownerResult.lastInsertRowid);

    const insertCategory = db.prepare(
      `INSERT INTO categories (owner_id, name, slug, description, sort_order)
       VALUES (?, ?, ?, ?, ?)`
    );

    const categoryRows = [
      {
        name: "DTF & Apparel",
        slug: "dtf-apparel",
        description:
          "Ready-to-press transfers and custom apparel for teams, launches and events.",
        sort: 1,
      },
      {
        name: "Banners & Signs",
        slug: "banners-signs",
        description:
          "Large-format banners, roll-ups and rigid signs made to be seen.",
        sort: 2,
      },
      {
        name: "Business Print",
        slug: "business-print",
        description:
          "Cards, flyers, booklets and stationery with a crisp, confident finish.",
        sort: 3,
      },
      {
        name: "Design Studio",
        slug: "design-studio",
        description:
          "Brand identities, campaign artwork and print-ready design from our in-house team.",
        sort: 5,
      },
      {
        name: "Fine Art Prints",
        slug: "fine-art-prints",
        description:
          "Giclée prints and canvas wraps for artists, galleries and considered interiors.",
        sort: 4,
      },
    ];

    const categoryIds = new Map<string, number>();
    for (const category of categoryRows) {
      const result = insertCategory.run(
        ownerId,
        category.name,
        category.slug,
        category.description,
        category.sort
      );
      categoryIds.set(category.slug, Number(result.lastInsertRowid));
    }

    const insertProduct = db.prepare(
      `INSERT INTO products (
        owner_id, category_id, name, slug, description, price_cents, compare_at_cents,
        sku, stock, image, unit_label, turnaround, made_to_order, featured,
        published, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`
    );

    const now = new Date().toISOString();
    const products = [
      {
        category: "dtf-apparel",
        name: "A3 DTF Transfer Sheet",
        slug: "a3-dtf-transfer-sheet",
        description:
          "A3 ready-to-press DTF transfer with vivid, stretch-resistant colour. Send us your artwork and we will print it ready for tees, totes and workwear. Price is per A3 sheet; bulk rates are available.",
        price: 1800,
        compareAt: 2400,
        sku: "IP-DTF-A3",
        stock: 500,
        image: "/images/products/dtf.svg",
        unit: "per A3 sheet",
        turnaround: "Ready in 1–2 days",
        madeToOrder: 1,
        featured: 1,
      },
      {
        category: "dtf-apparel",
        name: "Custom Tee Print",
        slug: "custom-tee-print",
        description:
          "A soft, mid-weight cotton tee finished with your artwork in full colour. Price includes one print position and a digital proof before production. Sizes S–3XL.",
        price: 3500,
        compareAt: 4200,
        sku: "IP-APP-01",
        stock: 250,
        image: "/images/products/tee.svg",
        unit: "per shirt",
        turnaround: "3–5 days",
        madeToOrder: 1,
        featured: 1,
      },
      {
        category: "banners-signs",
        name: "Vinyl Banner — 2 × 4 ft",
        slug: "vinyl-banner-2x4",
        description:
          "Weather-resistant 13oz vinyl banner with welded edges and brass grommets. A dependable choice for shopfronts, events and site hoardings. Price is for a 2 × 4 ft banner.",
        price: 6500,
        compareAt: null,
        sku: "IP-BAN-24",
        stock: 120,
        image: "/images/products/banner.svg",
        unit: "per 2 × 4 ft banner",
        turnaround: "2–4 days",
        madeToOrder: 1,
        featured: 1,
      },
      {
        category: "banners-signs",
        name: "Roll-Up Banner Stand",
        slug: "roll-up-banner-stand",
        description:
          "A retractable aluminium roll-up stand with a crisp, full-colour print. Comes with a padded carry bag and sets up in seconds. Ideal for markets, expos and reception areas.",
        price: 14500,
        compareAt: null,
        sku: "IP-BAN-RU",
        stock: 40,
        image: "/images/products/rollup.svg",
        unit: "per stand",
        turnaround: "3–5 days",
        madeToOrder: 1,
        featured: 1,
      },
      {
        category: "business-print",
        name: "Business Cards — 100",
        slug: "business-cards-100",
        description:
          "Heavyweight 350gsm cards with a soft-touch finish and full-colour print on both sides. Price is per 100 cards. Add spot gloss or rounded corners on request.",
        price: 4500,
        compareAt: 5500,
        sku: "IP-BIZ-100",
        stock: 300,
        image: "/images/products/cards.svg",
        unit: "per 100 cards",
        turnaround: "2–3 days",
        madeToOrder: 0,
        featured: 1,
      },
      {
        category: "business-print",
        name: "A5 Flyer Pack — 250",
        slug: "a5-flyer-pack-250",
        description:
          "A5 flyers printed on 170gsm silk stock, full colour on both sides. Great for launches, menus and local campaigns. Price is per 250 flyers.",
        price: 5500,
        compareAt: null,
        sku: "IP-FLY-250",
        stock: 250,
        image: "/images/products/flyers.svg",
        unit: "per 250 flyers",
        turnaround: "2–4 days",
        madeToOrder: 1,
        featured: 0,
      },
      {
        category: "business-print",
        name: "Vinyl Sticker Pack — 50",
        slug: "vinyl-sticker-pack-50",
        description:
          "Durable die-cut vinyl stickers with a weatherproof laminate. Perfect for packaging, laptops, helmets and brand drops. Price is per 50 stickers.",
        price: 2800,
        compareAt: null,
        sku: "IP-STK-50",
        stock: 400,
        image: "/images/products/stickers.svg",
        unit: "per 50 stickers",
        turnaround: "2–3 days",
        madeToOrder: 0,
        featured: 0,
      },
      {
        category: "fine-art-prints",
        name: "Giclée Art Print — A2",
        slug: "giclee-art-print-a2",
        description:
          "Gallery-quality giclée printing on 310gsm cotton rag with archival pigment inks. A2 size, with a white border for framing. Price is per print.",
        price: 4200,
        compareAt: 5000,
        sku: "IP-FA-A2",
        stock: 100,
        image: "/images/products/fineart.svg",
        unit: "per A2 print",
        turnaround: "3–5 days",
        madeToOrder: 0,
        featured: 1,
      },
      {
        category: "fine-art-prints",
        name: "Canvas Wrap — 16 × 20",
        slug: "canvas-wrap-16x20",
        description:
          "A stretched canvas wrap with a rich matte finish and clean gallery edges. Supplied ready to hang. Price is per canvas.",
        price: 9800,
        compareAt: null,
        sku: "IP-FA-CV",
        stock: 60,
        image: "/images/products/canvas.svg",
        unit: "per canvas",
        turnaround: "4–6 days",
        madeToOrder: 1,
        featured: 0,
      },
      {
        category: "design-studio",
        name: "Logo & Brand Kit",
        slug: "logo-brand-kit",
        description:
          "A complete identity package: logo suite, colour palette, typography, social templates and a print-ready brand guide. Includes two concept routes and two revision rounds.",
        price: 45000,
        compareAt: null,
        sku: "IP-DES-01",
        stock: 12,
        image: "/images/products/brandkit.svg",
        unit: "per project",
        turnaround: "1–2 weeks",
        madeToOrder: 1,
        featured: 1,
      },
      {
        category: "design-studio",
        name: "Event Signage Set",
        slug: "event-signage-set",
        description:
          "A coordinated set of event signs: one A1 welcome board, two A2 direction signs and three A3 info panels, printed on rigid 5mm foam board. Price is per set.",
        price: 22000,
        compareAt: null,
        sku: "IP-SGN-01",
        stock: 30,
        image: "/images/products/signage.svg",
        unit: "per set",
        turnaround: "5–7 days",
        madeToOrder: 1,
        featured: 0,
      },
    ];

    for (const product of products) {
      insertProduct.run(
        ownerId,
        categoryIds.get(product.category) ?? null,
        product.name,
        product.slug,
        product.description,
        product.price,
        product.compareAt,
        product.sku,
        product.stock,
        product.image,
        product.unit,
        product.turnaround,
        product.madeToOrder,
        product.featured,
        now,
        now
      );
    }

    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}
