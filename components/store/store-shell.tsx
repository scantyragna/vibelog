import { getCart } from "@/lib/cart";
import { getDb, toPlainRows } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { getStoreThemeStyle } from "@/lib/theme";
import type { Category } from "@/lib/types";
import { SiteFooter } from "@/components/store/site-footer";
import { SiteHeader } from "@/components/store/site-header";

export async function StoreShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const settings = getSettings();
  const themeStyle = getStoreThemeStyle(
    settings.theme_primary,
    settings.theme_accent,
    settings.business_type
  );
  const cart = await getCart();
  const categories = toPlainRows(
    getDb()
      .prepare("SELECT * FROM categories ORDER BY sort_order ASC, name ASC")
      .all() as unknown as Category[]
  );

  return (
    <div className="store-shell" style={themeStyle}>
      <SiteHeader settings={settings} cartCount={cart.item_count} />
      <main>{children}</main>
      <SiteFooter settings={settings} categories={categories} />
    </div>
  );
}
