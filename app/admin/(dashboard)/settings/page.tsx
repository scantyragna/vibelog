import type { Metadata } from "next";
import { SettingsForm } from "@/components/admin/settings-form";
import { BrandBuilder } from "@/components/admin/brand-builder";
import { FlashMessage } from "@/components/flash-message";
import { requireAdmin } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { firstParam } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Store settings",
};

type SettingsPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function SettingsPage({ searchParams }: SettingsPageProps) {
  const params = await searchParams;
  const flash = firstParam(params.flash);
  const user = await requireAdmin();
  const settings = await getSettings(user.id);

  return (
    <>
      <div className="admin-page-head">
        <div>
          <p className="eyebrow">Configuration</p>
          <h1>Store settings</h1>
          <p>Manage the identity, contact details, delivery prices and homepage copy.</p>
        </div>
      </div>
      {flash ? <FlashMessage className="admin-flash" message={flash} /> : null}
      <BrandBuilder />
      <SettingsForm settings={settings} />
    </>
  );
}
