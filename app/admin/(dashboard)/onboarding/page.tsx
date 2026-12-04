import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { OnboardingBuilder } from "@/components/admin/onboarding-builder";

export const metadata: Metadata = { title: "Build your store" };

export default async function OnboardingPage() {
  const user = await requireAdmin();
  const row = await getDb().prepare("SELECT * FROM stores WHERE owner_id = ?").get(user.id) as Record<string, unknown> | undefined;
  if (!row) redirect("/admin");
  if (row.onboarding_complete === 1) redirect("/admin");

  return (
    <>
      <div className="admin-page-head">
        <div>
          <p className="eyebrow">Store setup</p>
          <h1>Let’s design your first storefront.</h1>
          <p>Tell us about your business, then choose from three AI-designed storefront layouts.</p>
        </div>
      </div>
      <OnboardingBuilder
        store={{
          name: String(row.name || ""),
          slug: String(row.slug || ""),
          phone: String(row.phone || ""),
          email: String(row.email || ""),
        }}
      />
    </>
  );
}
