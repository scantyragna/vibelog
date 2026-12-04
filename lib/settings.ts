import { getDb, toPlainRow } from "@/lib/db";
import type { Settings } from "@/lib/types";

export async function getSettings(ownerId?: number): Promise<Settings> {
  const db = getDb();
  const tenantSettings = ownerId
    ? toPlainRow(
        (await db.prepare(
          `SELECT id, slug AS store_slug, name AS store_name, brand_tag, logo_image,
                  theme_primary, theme_accent, business_type, tagline,
                  email AS contact_email, phone, whatsapp, address, instagram,
                  facebook, tiktok, business_hours, currency, shipping_fee_cents,
                  free_shipping_threshold_cents, announcement, hero_title, hero_text,
                  about_text, turnaround_note, updated_at
           FROM stores WHERE owner_id = ?`
        ).get(ownerId)) as Settings | undefined
      )
    : undefined;
  const settings = tenantSettings ?? toPlainRow(
    (await db.prepare("SELECT * FROM settings WHERE id = 1").get()) as Settings | undefined
  );

  if (!settings) {
    throw new Error("Store settings are missing.");
  }

  return settings;
}
