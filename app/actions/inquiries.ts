"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { generateInquiryReference, isInquiryStatus } from "@/lib/inquiries";
import type { ActionState } from "@/lib/types";
import { isEmail } from "@/lib/utils";

export async function submitInquiryAction(
  _previous: ActionState,
  formData: FormData
): Promise<ActionState> {
  const values: Record<string, string> = {
    name: String(formData.get("name") ?? "").trim(),
    email: String(formData.get("email") ?? "").trim(),
    phone: String(formData.get("phone") ?? "").trim(),
    company: String(formData.get("company") ?? "").trim(),
    category_id: String(formData.get("category_id") ?? "").trim(),
    product_id: String(formData.get("product_id") ?? "").trim(),
    quantity: String(formData.get("quantity") ?? "").trim(),
    budget: String(formData.get("budget") ?? "").trim(),
    deadline: String(formData.get("deadline") ?? "").trim(),
    message: String(formData.get("message") ?? "").trim(),
  };

  // Simple honeypot. Real visitors never fill this in.
  if (String(formData.get("website") ?? "").trim()) {
    redirect("/contact?sent=received");
  }

  const fieldErrors: Record<string, string> = {};

  if (values.name.length < 2) {
    fieldErrors.name = "Tell us your name.";
  } else if (values.name.length > 120) {
    fieldErrors.name = "Keep your name under 120 characters.";
  }

  if (!isEmail(values.email) || values.email.length > 200) {
    fieldErrors.email = "Enter a valid email address.";
  }

  if (values.phone.length > 40) {
    fieldErrors.phone = "Keep the phone number under 40 characters.";
  }

  if (values.company.length > 120) {
    fieldErrors.company = "Keep the company name under 120 characters.";
  }

  if (values.quantity.length > 80) {
    fieldErrors.quantity = "Keep the quantity under 80 characters.";
  }

  if (values.budget.length > 80) {
    fieldErrors.budget = "Keep the budget under 80 characters.";
  }

  if (values.deadline.length > 80) {
    fieldErrors.deadline = "Keep the deadline under 80 characters.";
  }

  if (values.message.length < 10) {
    fieldErrors.message = "Tell us a little more about the project.";
  } else if (values.message.length > 3000) {
    fieldErrors.message = "Keep the project details under 3,000 characters.";
  }

  const db = getDb();

  let categoryId: number | null = null;
  if (values.category_id) {
    const parsed = Number(values.category_id);
    const category = await db
      .prepare("SELECT id FROM categories WHERE id = ?")
      .get(parsed);
    if (!category) {
      fieldErrors.category_id = "Choose a valid service.";
    } else {
      categoryId = parsed;
    }
  }

  let productId: number | null = null;
  if (values.product_id) {
    const parsed = Number(values.product_id);
    const product = await db
      .prepare(
        "SELECT id, category_id FROM products WHERE id = ? AND published = 1"
      )
      .get(parsed) as { id: number; category_id: number | null } | undefined;
    if (!product) {
      fieldErrors.product_id = "Choose a valid product.";
    } else {
      productId = parsed;
      if (!categoryId && product.category_id) {
        categoryId = product.category_id;
      }
    }
  }

  if (Object.keys(fieldErrors).length > 0) {
    return { fieldErrors, values };
  }

  const reference = await generateInquiryReference();
  const now = new Date().toISOString();

  try {
    await db.prepare(
      `INSERT INTO inquiries (
        reference, name, email, phone, company, category_id, product_id,
        quantity, budget, deadline, message, status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'new', ?, ?)`
    ).run(
      reference,
      values.name,
      values.email,
      values.phone,
      values.company,
      categoryId,
      productId,
      values.quantity,
      values.budget,
      values.deadline,
      values.message,
      now,
      now
    );
  } catch (error) {
    console.error("Failed to save inquiry:", error);
    return {
      error:
        "Your enquiry could not be sent. Please try again, or email us directly.",
      values,
    };
  }

  revalidatePath("/admin", "layout");
  redirect(`/contact?sent=${encodeURIComponent(reference)}`);
}

export async function updateInquiryAction(formData: FormData): Promise<void> {
  const owner = await requireAdmin();

  const id = Number(formData.get("id"));
  const status = String(formData.get("status") ?? "");
  const adminNote = String(formData.get("admin_note") ?? "").trim();

  if (!Number.isInteger(id) || id <= 0) {
    redirect("/admin/inquiries?error=That+enquiry+could+not+be+found.");
  }

  if (!isInquiryStatus(status)) {
    redirect(`/admin/inquiries/${id}?error=Choose+a+valid+enquiry+status.`);
  }

  if (adminNote.length > 3000) {
    redirect(
      `/admin/inquiries/${id}?error=${encodeURIComponent(
        "Keep the internal note under 3,000 characters."
      )}`
    );
  }

  const db = getDb();
  const existing = await db
    .prepare("SELECT id FROM inquiries WHERE id = ? AND owner_id = ?")
    .get(id, owner.id);

  if (!existing) {
    redirect("/admin/inquiries?error=That+enquiry+could+not+be+found.");
  }

  try {
    await db.prepare(
      "UPDATE inquiries SET status = ?, admin_note = ?, updated_at = ? WHERE id = ? AND owner_id = ?"
    ).run(status, adminNote, new Date().toISOString(), id, owner.id);
  } catch (error) {
    console.error("Failed to update inquiry:", error);
    redirect(`/admin/inquiries/${id}?error=The+enquiry+could+not+be+updated.`);
  }

  revalidatePath("/admin", "layout");
  redirect(
    `/admin/inquiries/${id}?flash=${encodeURIComponent("Enquiry updated.")}`
  );
}
