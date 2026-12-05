"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { logoutAction } from "@/app/actions/auth";
import {
  AsterMark,
  DashboardIcon,
  ExternalIcon,
  FolderIcon,
  LogOutIcon,
  MegaphoneIcon,
  OrdersIcon,
  PackageIcon,
  SettingsIcon,
} from "@/components/icons";
import type { AdminUser } from "@/lib/types";

const NAV_ITEMS = [
  { href: "/admin", label: "Overview", icon: DashboardIcon, exact: true },
  { href: "/admin/products", label: "Products", icon: PackageIcon },
  { href: "/admin/categories", label: "Categories", icon: FolderIcon },
  { href: "/admin/orders", label: "Orders", icon: OrdersIcon },
  { href: "/admin/ad-studio", label: "Ad Studio", icon: MegaphoneIcon },
  { href: "/admin/settings", label: "Store settings", icon: SettingsIcon },
];

function isActive(pathname: string, href: string, exact = false): boolean {
  if (exact) return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

function Brand({ storeName }: { storeName: string }) {
  return (
    <Link href="/admin" className="brand">
      <span className="brand-mark">
        <AsterMark />
      </span>
      <span className="brand-text">
        <span className="brand-name">Vibelogue</span>
        <span className="brand-tag">{storeName} workspace</span>
      </span>
    </Link>
  );
}

type AdminChromeProps = {
  user: AdminUser;
  storeName: string;
  storeSlug?: string;
  storefrontUrl?: string;
  storefrontReady?: boolean;
};

export function AdminSidebar({ user, storeName, storeSlug, storefrontUrl, storefrontReady }: AdminChromeProps) {
  const pathname = usePathname();
  const initial = (user.name || user.email).trim().charAt(0).toUpperCase();

  return (
    <aside className="admin-sidebar">
      <div className="admin-brand">
        <Brand storeName={storeName} />
      </div>

      <nav className="admin-nav" aria-label="Admin navigation">
        <span className="admin-nav-label">Manage</span>
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={isActive(pathname, item.href, item.exact) ? "is-active" : ""}
            >
              <Icon />
              {item.label}
            </Link>
          );
        })}

        <span className="admin-nav-label">Storefront</span>
        <a
          href={storefrontUrl || (storeSlug ? `/stores/${storeSlug}` : "/admin/onboarding")}
          target={storefrontReady ? "_blank" : undefined}
          rel={storefrontReady ? "noreferrer" : undefined}
        >
          <ExternalIcon />
          {storefrontReady ? "View store" : "Finish store setup"}
        </a>
      </nav>

      <div className="admin-sidebar-foot">
        <div className="admin-user">
          <span className="admin-avatar">{initial}</span>
          <span className="admin-user-info">
            <strong>{user.name}</strong>
            <span>{user.email}</span>
          </span>
        </div>

        <div className="admin-sidebar-actions">
          <a
            href={storefrontUrl || (storeSlug ? `/stores/${storeSlug}` : "/admin/onboarding")}
            target={storefrontReady ? "_blank" : undefined}
            rel={storefrontReady ? "noreferrer" : undefined}
          >
            <ExternalIcon />
            {storefrontReady ? "Open storefront" : "Finish store setup"}
          </a>
          <form action={logoutAction}>
            <button type="submit">
              <LogOutIcon />
              Sign out
            </button>
          </form>
        </div>
      </div>
    </aside>
  );
}

export function AdminMobileBar({ user, storeName, storeSlug, storefrontUrl, storefrontReady }: AdminChromeProps) {
  const pathname = usePathname();

  return (
    <div className="admin-mobile-bar">
      <div className="admin-mobile-top">
        <Brand storeName={storeName} />
        <div className="admin-mobile-actions">
          <a
            href={storefrontUrl || (storeSlug ? `/stores/${storeSlug}` : "/admin/onboarding")}
            target={storefrontReady ? "_blank" : undefined}
            rel={storefrontReady ? "noreferrer" : undefined}
          >
            <ExternalIcon />
            {storefrontReady ? "Store" : "Finish setup"}
          </a>
          <form action={logoutAction}>
            <button type="submit">
              <LogOutIcon />
              Sign out
            </button>
          </form>
        </div>
      </div>
      <nav className="admin-mobile-nav" aria-label="Admin navigation">
        {NAV_ITEMS.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={isActive(pathname, item.href, item.exact) ? "is-active" : ""}
          >
            {item.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
