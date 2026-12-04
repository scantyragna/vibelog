import { DatabaseSync } from "node:sqlite";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { Client } from "pg";
import { createClient } from "@supabase/supabase-js";

const TABLES = [
  "admin_users",
  "settings",
  "stores",
  "categories",
  "products",
  "orders",
  "order_items",
  "invoices",
  "order_events",
  "inquiries",
  "ad_creatives",
  "ad_media",
  "social_connections",
];
const EMPTY_TARGET_TABLES = [
  ...TABLES,
  "sessions",
  "auth_rate_limits",
  "voicemail_threads",
  "voicemail_messages",
];
const REQUIRED_TABLES = [
  "admin_users",
  "settings",
  "stores",
  "categories",
  "products",
  "orders",
  "order_items",
  "invoices",
  "order_events",
  "inquiries",
];
const IDENTITY_TABLES = [
  "admin_users",
  "stores",
  "categories",
  "products",
  "orders",
  "order_items",
  "invoices",
  "order_events",
  "inquiries",
  "ad_creatives",
  "ad_media",
  "social_connections",
];
const IMPORT_FLAG = "--confirm-import";
const UPLOAD_BUCKET = "store-media";
const UPLOAD_PATH_PATTERN =
  /^\/uploads\/([\da-f-]{36}\.(?:avif|gif|jpe?g|png|webp|mov|mp4|webm))$/i;

function requiredEnv(name) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`${name} must be set before importing.`);
  return value;
}

function sqliteRows(source, table) {
  return source.prepare(`SELECT * FROM "${table}"`).all();
}

function collectUploadNames(tables) {
  const names = new Set();
  const addPath = (value) => {
    if (typeof value !== "string") return;
    const match = UPLOAD_PATH_PATTERN.exec(value);
    if (match) names.add(match[1]);
  };

  for (const row of tables.settings ?? []) addPath(row.logo_image);
  for (const row of tables.stores ?? []) {
    addPath(row.logo_image);
    let gallery;
    try {
      gallery = JSON.parse(row.gallery_images || "[]");
    } catch {
      throw new Error("A store has invalid gallery image data; import stopped.");
    }
    if (!Array.isArray(gallery)) {
      throw new Error("A store gallery must be a JSON array; import stopped.");
    }
    for (const imagePath of gallery) addPath(imagePath);
  }
  for (const row of tables.products ?? []) addPath(row.image);
  for (const row of tables.ad_creatives ?? []) addPath(row.image_url);
  for (const row of tables.ad_media ?? []) addPath(row.path);
  return [...names];
}

async function assertTargetIsEmpty(client) {
  for (const table of EMPTY_TARGET_TABLES) {
    const result = await client.query(
      `SELECT COUNT(*)::text AS count FROM public.${table}`
    );
    const count = Number(result.rows[0].count);
    if (table === "settings" && count === 1) {
      const settings = await client.query(
        "SELECT id, store_name, tagline, contact_email FROM public.settings"
      );
      const seed = settings.rows[0];
      if (
        seed?.id === 1 &&
        seed.store_name === "Vibelogue" &&
        seed.tagline === "" &&
        seed.contact_email === ""
      ) {
        continue;
      }
    }
    if (count > 0) {
      throw new Error(
        `Target table public.${table} is not empty. No data was imported.`
      );
    }
  }
}

async function validateSourceTables(source) {
  const present = new Set(
    source
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table'")
      .all()
      .map((row) => row.name)
  );
  const missing = REQUIRED_TABLES.filter((table) => !present.has(table));
  if (missing.length) {
    throw new Error(`SQLite source is missing required tables: ${missing.join(", ")}.`);
  }

  const tables = {};
  for (const table of TABLES) {
    if (present.has(table)) tables[table] = sqliteRows(source, table);
  }
  return tables;
}

async function validateTargetColumns(client, tables) {
  for (const [table, rows] of Object.entries(tables)) {
    if (!rows.length) continue;
    const target = await client.query(
      "SELECT column_name FROM information_schema.columns WHERE table_schema = 'public' AND table_name = $1",
      [table]
    );
    const targetColumns = new Set(target.rows.map((row) => row.column_name));
    const sourceColumns = Object.keys(rows[0]);
    const missing = sourceColumns.filter((column) => !targetColumns.has(column));
    if (missing.length) {
      throw new Error(
        `SQLite table ${table} has columns missing from Postgres: ${missing.join(", ")}.`
      );
    }
  }
}

async function importUploadFiles(supabase, names, uploadsDirectory, uploaded) {
  for (const fileName of names) {
    const filePath = path.join(uploadsDirectory, fileName);
    if (!existsSync(filePath)) {
      throw new Error(`Referenced upload is missing: ${fileName}. Import stopped.`);
    }
    const { error } = await supabase.storage
      .from(UPLOAD_BUCKET)
      .upload(fileName, await readFile(filePath), {
        cacheControl: "31536000",
        upsert: false,
      });
    if (error) {
      throw new Error(`Could not import upload ${fileName}: ${error.message}`);
    }
    uploaded.push(fileName);
  }
}

async function insertRows(client, tables) {
  const counts = {};
  for (const table of TABLES) {
    const rows = tables[table] ?? [];
    counts[table] = 0;
    for (const row of rows) {
      const columns = Object.keys(row);
      const quotedColumns = columns.map((column) => `"${column}"`).join(", ");
      const placeholders = columns.map((_, index) => `$${index + 1}`).join(", ");
      await client.query(
        `INSERT INTO public.${table} (${quotedColumns}) VALUES (${placeholders})`,
        columns.map((column) => row[column])
      );
      counts[table] += 1;
    }
  }

  for (const table of IDENTITY_TABLES) {
    await client.query(
      `SELECT setval(pg_get_serial_sequence('public.${table}', 'id'), COALESCE(MAX(id), 1), COUNT(*) > 0) FROM public.${table}`
    );
  }
  return counts;
}

async function main() {
  if (!process.argv.includes(IMPORT_FLAG)) {
    throw new Error(
      `Import refused. Review the source and target, then rerun with ${IMPORT_FLAG}.`
    );
  }

  const databaseUrl = requiredEnv("DATABASE_URL");
  const supabaseUrl = requiredEnv("SUPABASE_URL");
  const supabaseKey = requiredEnv("SUPABASE_SERVICE_ROLE_KEY");
  const sqlitePath = path.resolve(requiredEnv("SQLITE_IMPORT_PATH"));
  if (!existsSync(sqlitePath)) {
    throw new Error(`SQLite source file does not exist: ${sqlitePath}`);
  }

  const supabase = createClient(supabaseUrl, supabaseKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const client = new Client({
    connectionString: databaseUrl,
    ssl: {
      ca: await readFile(path.join(process.cwd(), "supabase-ca.crt"), "utf8"),
      rejectUnauthorized: true,
    },
    application_name: "vibelogue-sqlite-import",
  });
  const uploadsDirectory = path.resolve(
    process.env.SQLITE_UPLOADS_DIR?.trim() ||
      process.env.UPLOADS_DIR?.trim() ||
      path.join(process.cwd(), "public", "uploads")
  );
  const sqlite = new DatabaseSync(sqlitePath);
  let tables;
  try {
    tables = await validateSourceTables(sqlite);
    if (tables.admin_users.length === 0 || tables.settings.length !== 1) {
      throw new Error("SQLite source must contain at least one owner and exactly one settings row.");
    }
  } catch (error) {
    sqlite.close();
    throw error;
  }

  let uploadedFiles = [];
  let connected = false;
  let inTransaction = false;

  try {
    await client.connect();
    connected = true;
    await assertTargetIsEmpty(client);
    await validateTargetColumns(client, tables);

    const uploadNames = collectUploadNames(tables);
    await importUploadFiles(
      supabase,
      uploadNames,
      uploadsDirectory,
      uploadedFiles
    );

    await client.query("BEGIN");
    inTransaction = true;
    await client.query("DELETE FROM public.settings");
    const counts = await insertRows(client, tables);

    for (const table of TABLES) {
      const result = await client.query(
        `SELECT COUNT(*)::text AS count FROM public.${table}`
      );
      if (Number(result.rows[0].count) !== counts[table]) {
        throw new Error(`Postgres verification failed for table ${table}.`);
      }
    }

    await client.query("COMMIT");
    inTransaction = false;
    console.log(JSON.stringify({
      importedRows: counts,
      importedUploads: uploadedFiles.length,
      source: path.basename(sqlitePath),
    }, null, 2));
  } catch (error) {
    if (inTransaction) {
      await client.query("ROLLBACK");
      inTransaction = false;
    }
    if (uploadedFiles.length) {
      const { error: cleanupError } = await supabase.storage
        .from(UPLOAD_BUCKET)
        .remove(uploadedFiles);
      if (cleanupError) {
        console.error(`Upload cleanup failed: ${cleanupError.message}`);
      }
    }
    throw error;
  } finally {
    sqlite.close();
    if (connected) await client.end();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : "SQLite import failed.");
  process.exitCode = 1;
});
