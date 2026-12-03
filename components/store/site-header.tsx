import Link from "next/link";
import { AsterMark, BagIcon, LockIcon } from "@/components/icons";
import type { Settings } from "@/lib/types";

type SiteHeaderProps = {
  settings: Settings;
  cartCount: number;
};

export function SiteHeader({ settings, cartCount }: SiteHeaderProps) {
  return (
    <>
      {settings.announcement ? (
        <div className="announcement">{settings.announcement}</div>
      ) : null}
      <header className="site-header">
        <div className="container header-inner">
          <Link href="/stores/ink-and-press" className="brand" aria-label={`${settings.store_name} home`}>
            <span className={`brand-mark ${settings.logo_image ? "brand-logo" : ""}`}>
              {settings.logo_image ? (
                <img
                  src={settings.logo_image}
                  alt=""
                />
              ) : (
                <AsterMark />
              )}
            </span>
            <span className="brand-text">
              <span className="brand-name">{settings.store_name}</span>
              <span className="brand-tag">{settings.brand_tag || "Print & design studio"}</span>
            </span>
          </Link>

          <nav className="site-nav" aria-label="Main navigation">
            <Link href="/stores/ink-and-press#shop">Shop</Link>
            <Link href="/#services">Services</Link>
            <Link href="/about">About</Link>
            <Link href="/contact">Get a quote</Link>
            <Link href="/orders">Track order</Link>
          </nav>

          <div className="header-actions">
            <Link href="/cart" className="cart-link" aria-label={`Bag, ${cartCount} items`}>
              <BagIcon />
              <span>Bag</span>
              <span className="cart-count">{cartCount}</span>
            </Link>
            <Link href="/admin" className="owner-link">
              <LockIcon />
              Owner
            </Link>
          </div>
        </div>
      </header>
    </>
  );
}
