"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { CURRENCIES, parseMoneyToCents } from "@/lib/money";
import type { ActionState } from "@/lib/types";
import { deleteUploadedImage, saveImageUpload } from "@/lib/uploads";
import { isEmail } from "@/lib/utils";

export async function saveSettingsAction(
  _previous: ActionState,
  formData: FormData
): Promise<ActionState> {
  const owner = await requireAdmin();

  const storeName = String(formData.get("store_name") ?? "").trim();
  const brandTag = String(formData.get("brand_tag") ?? "").trim();
  const themePrimary = String(formData.get("theme_primary") ?? "").trim();
  const themeAccent = String(formData.get("theme_accent") ?? "").trim();
  const businessType = String(formData.get("business_type") ?? "").trim();
  const tagline = String(formData.get("tagline") ?? "").trim();
  const contactEmail = String(formData.get("contact_email") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const whatsapp = String(formData.get("whatsapp") ?? "").trim();
  const address = String(formData.get("address") ?? "").trim();
  const instagram = String(formData.get("instagram") ?? "").trim();
  const facebook = String(formData.get("facebook") ?? "").trim();
  const tiktok = String(formData.get("tiktok") ?? "").trim();
  const businessHours = String(formData.get("business_hours") ?? "").trim();
  const currency = String(formData.get("currency") ?? "").trim().toUpperCase();
  const shippingRaw = String(formData.get("shipping_fee") ?? "").trim();
  const thresholdRaw = String(formData.get("free_shipping_threshold") ?? "").trim();
  const announcement = String(formData.get("announcement") ?? "").trim();
  const heroTitle = String(formData.get("hero_title") ?? "").trim();
  const heroText = String(formData.get("hero_text") ?? "").trim();
  const aboutText = String(formData.get("about_text") ?? "").trim();
  const turnaroundNote = String(formData.get("turnaround_note") ?? "").trim();
  const logoFile = formData.get("logo_file");
  const removeLogo = String(formData.get("remove_logo") ?? "") === "1";

  const fieldErrors: Record<string, string> = {};

  if (!storeName) {
    fieldErrors.store_name = "Give your store a name.";
  } else if (storeName.length > 80) {
    fieldErrors.store_name = "Keep the store name under 80 characters.";
  }

  if (brandTag.length > 80) {
    fieldErrors.brand_tag = "Keep the brand label under 80 characters.";
  }

  if (!/^#[\da-f]{6}$/i.test(themePrimary)) {
    fieldErrors.theme_primary = "Choose a valid primary color.";
  }

  if (!/^#[\da-f]{6}$/i.test(themeAccent)) {
    fieldErrors.theme_accent = "Choose a valid accent color.";
  }

  if (!["food", "retail", "beauty", "services", "other"].includes(businessType)) {
    fieldErrors.business_type = "Choose a supported business type.";
  }

  if (tagline.length > 160) {
    fieldErrors.tagline = "Keep the tagline under 160 characters.";
  }

  if (!isEmail(contactEmail)) {
    fieldErrors.contact_email = "Enter a valid contact email.";
  }

  if (phone.length > 40) {
    fieldErrors.phone = "Keep the phone number under 40 characters.";
  }

  if (whatsapp.length > 40) {
    fieldErrors.whatsapp = "Keep the WhatsApp number under 40 characters.";
  }

  if (address.length > 300) {
    fieldErrors.address = "Keep the address under 300 characters.";
  }

  if (instagram.length > 120) {
    fieldErrors.instagram = "Keep the Instagram handle under 120 characters.";
  }

  if (facebook.length > 120) {
    fieldErrors.facebook = "Keep the Facebook handle under 120 characters.";
  }

  if (tiktok.length > 120) {
    fieldErrors.tiktok = "Keep the TikTok handle under 120 characters.";
  }

  if (businessHours.length > 120) {
    fieldErrors.business_hours = "Keep the opening hours under 120 characters.";
  }

  if (!CURRENCIES.some((item) => item.code === currency)) {
    fieldErrors.currency = "Choose a supported currency.";
  }

  const shippingCents = parseMoneyToCents(shippingRaw);
  if (shippingCents === null) {
    fieldErrors.shipping_fee = "Enter a valid delivery fee.";
  }

  const thresholdCents = parseMoneyToCents(thresholdRaw);
  if (thresholdCents === null) {
    fieldErrors.free_shipping_threshold =
      "Enter a valid threshold, or 0 to disable it.";
  }

  if (announcement.length > 200) {
    fieldErrors.announcement = "Keep the announcement under 200 characters.";
  }

  if (heroTitle.length > 140) {
    fieldErrors.hero_title = "Keep the heading under 140 characters.";
  }

  if (heroText.length > 500) {
    fieldErrors.hero_text = "Keep the hero text under 500 characters.";
  }

  if (aboutText.length > 4000) {
    fieldErrors.about_text = "Keep the story under 4,000 characters.";
  }

  if (turnaroundNote.length > 300) {
    fieldErrors.turnaround_note = "Keep the turnaround note under 300 characters.";
  }

  if (Object.keys(fieldErrors).length > 0) {
    return { fieldErrors };
  }

  let uploadedLogo: string | null = null;
  if (logoFile instanceof File && logoFile.size > 0) {
    const upload = await saveImageUpload(logoFile);
    if (!upload.ok) return { fieldErrors: { logo: upload.error } };
    uploadedLogo = upload.path;
  }

  const db = getDb();
  const tenantExisting = await db
    .prepare("SELECT logo_image FROM stores WHERE owner_id = ?")
    .get(owner.id) as { logo_image: string } | undefined;
  const legacyExisting = tenantExisting
    ? undefined
    : await db.prepare("SELECT logo_image FROM settings WHERE id = 1").get() as
        | { logo_image: string }
        | undefined;
  const existingLogo = tenantExisting?.logo_image ?? legacyExisting?.logo_image;
  if (existingLogo === undefined) {
    if (uploadedLogo) await deleteUploadedImage(uploadedLogo);
    return { error: "Store settings are missing. Please reload and try again." };
  }

  const logoImage = uploadedLogo ?? (removeLogo ? "" : existingLogo);

  try {
    if (tenantExisting) {
      await db.prepare(
        `UPDATE stores SET
          name = ?, brand_tag = ?, logo_image = ?, theme_primary = ?,
          theme_accent = ?, business_type = ?, tagline = ?, email = ?,
          phone = ?, whatsapp = ?, address = ?, instagram = ?, facebook = ?,
          tiktok = ?, business_hours = ?, currency = ?, shipping_fee_cents = ?,
          free_shipping_threshold_cents = ?, announcement = ?, hero_title = ?,
          hero_text = ?, about_text = ?, turnaround_note = ?, updated_at = ?
        WHERE owner_id = ?`
      ).run(
        storeName,
        brandTag,
        logoImage,
        themePrimary.toLowerCase(),
        themeAccent.toLowerCase(),
        businessType,
        tagline,
        contactEmail,
        phone,
        whatsapp,
        address,
        instagram,
        facebook,
        tiktok,
        businessHours,
        currency,
        shippingCents as number,
        thresholdCents as number,
        announcement,
        heroTitle,
        heroText,
        aboutText,
        turnaroundNote,
        new Date().toISOString(),
        owner.id
      );
    } else {
      await db.prepare(
        `UPDATE settings SET
          store_name = ?, brand_tag = ?, logo_image = ?, theme_primary = ?,
          theme_accent = ?, business_type = ?, tagline = ?, contact_email = ?,
          phone = ?, whatsapp = ?, address = ?, instagram = ?, facebook = ?,
          tiktok = ?, business_hours = ?, currency = ?, shipping_fee_cents = ?,
          free_shipping_threshold_cents = ?, announcement = ?, hero_title = ?,
          hero_text = ?, about_text = ?, turnaround_note = ?, updated_at = ?
        WHERE id = 1`
      ).run(
        storeName, brandTag, logoImage, themePrimary.toLowerCase(),
        themeAccent.toLowerCase(), businessType, tagline, contactEmail,
        phone, whatsapp, address, instagram, facebook, tiktok, businessHours,
        currency, shippingCents as number, thresholdCents as number,
        announcement, heroTitle, heroText, aboutText, turnaroundNote,
        new Date().toISOString()
      );
    }
  } catch (error) {
    console.error("Failed to save settings:", error);
    if (uploadedLogo) await deleteUploadedImage(uploadedLogo);
    return { error: "Settings could not be saved. Please try again." };
  }

  if (
    existingLogo &&
    existingLogo !== logoImage &&
    existingLogo.startsWith("/uploads/")
  ) {
    await deleteUploadedImage(existingLogo);
  }

  revalidatePath("/", "layout");
  redirect(
    `/admin/settings?flash=${encodeURIComponent("Store settings saved.")}`
  );
}
