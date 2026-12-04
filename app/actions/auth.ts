"use server";

import { redirect } from "next/navigation";
import { createSession, destroySession } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { hashPassword, verifyPassword } from "@/lib/password";
import { consumeAuthRateLimit } from "@/lib/rate-limit";
import type { ActionState } from "@/lib/types";
import { RESERVED_STOREFRONT_SUBDOMAINS } from "@/lib/storefront-domain";

type LoginUser = {
  id: number;
  email: string;
  password_hash: string;
};

export async function loginAction(
  _previous: ActionState,
  formData: FormData
): Promise<ActionState> {
  const rateLimit = await consumeAuthRateLimit("login", 10, 15 * 60 * 1000);
  if (!rateLimit.allowed) {
    return { error: "Too many sign-in attempts. Please try again later." };
  }

  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    return {
      error: "Enter your email and password.",
      values: { email },
    };
  }

  const user = await getDb()
    .prepare("SELECT id, email, password_hash FROM admin_users WHERE email = ?")
    .get(email) as LoginUser | undefined;

  if (!user || !verifyPassword(password, user.password_hash)) {
    return {
      error: "That email and password combination doesn't match our records.",
      values: { email },
    };
  }

  await createSession(user.id);
  redirect("/admin");
}

function slugifyStoreName(value: string): string {
  const base = value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 48);
  return base || "my-business";
}

export async function signupAction(
  _previous: ActionState,
  formData: FormData
): Promise<ActionState> {
  const rateLimit = await consumeAuthRateLimit("signup", 5, 60 * 60 * 1000);
  if (!rateLimit.allowed) {
    return { error: "Too many account requests. Please try again later." };
  }

  const name = String(formData.get("name") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");

  if (!name || name.length > 80) return { error: "Enter your business name (80 characters or fewer).", values: { name, email, phone } };
  if (!phone || phone.length > 40) return { error: "Enter a valid phone number.", values: { name, email, phone } };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "Enter a valid email address.", values: { name, email, phone } };
  if (password.length < 12) return { error: "Use a password with at least 12 characters.", values: { name, email, phone } };

  const db = getDb();
  if (await db.prepare("SELECT 1 FROM admin_users WHERE email = ?").get(email)) {
    return { error: "An account already exists with this email.", values: { name, email, phone } };
  }

  const baseSlug = slugifyStoreName(name);
  let slug = baseSlug;
  let suffix = 2;
  while (
    RESERVED_STOREFRONT_SUBDOMAINS.has(slug) ||
    await db.prepare("SELECT 1 FROM stores WHERE slug = ?").get(slug)
  ) {
    slug = `${baseSlug}-${suffix++}`;
  }

  const passwordHash = hashPassword(password);
  let userId: number;
  try {
    userId = await db.transaction(async (tx) => {
      const user = await tx.prepare(`INSERT INTO admin_users
      (email, phone, name, password_hash, store_slug, onboarding_complete)
      VALUES (?, ?, ?, ?, ?, 0)
      RETURNING id`).get(email, phone, name, passwordHash, slug) as
        | { id: number }
        | undefined;
      if (!user) throw new Error("Account insert did not return an ID.");

      await tx.prepare(`INSERT INTO stores
      (owner_id, slug, name, phone, email, theme_primary, theme_accent, onboarding_complete)
      VALUES (?, ?, ?, ?, ?, '#315c48', '#ef7358', 0)`).run(user.id, slug, name, phone, email);
      return Number(user.id);
    });
  } catch {
    return { error: "We could not create the account. Please try again.", values: { name, email, phone } };
  }
  await createSession(userId);
  redirect("/admin/onboarding");
}

export async function logoutAction(): Promise<void> {
  await destroySession();
  redirect("/admin/login");
}
