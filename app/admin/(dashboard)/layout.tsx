import { AdminMobileBar, AdminSidebar } from "@/components/admin/admin-chrome";
import { requireAdmin } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { getDb } from "@/lib/db";
import { getStorefrontUrl } from "@/lib/public-url";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireAdmin();
  const settings = await getSettings(user.id);
  const tenantStore = await getDb().prepare("SELECT name, slug, onboarding_complete FROM stores WHERE owner_id = ?").get(user.id) as
    | { name: string; slug: string; onboarding_complete: number }
    | undefined;
  const storeName = tenantStore?.name || settings.store_name;
  const storeSlug = tenantStore?.slug;
  const storefrontReady = tenantStore?.onboarding_complete === 1;
  const storefrontUrl = storefrontReady && storeSlug
    ? getStorefrontUrl(storeSlug)
    : "/admin/onboarding";

  return (
    <div className="admin-shell">
      <AdminSidebar user={user} storeName={storeName} storeSlug={storeSlug} storefrontUrl={storefrontUrl} storefrontReady={storefrontReady} />
      <div className="admin-main">
        <AdminMobileBar user={user} storeName={storeName} storeSlug={storeSlug} storefrontUrl={storefrontUrl} storefrontReady={storefrontReady} />
        <div className="admin-content">{children}</div>
      </div>
    </div>
  );
}
