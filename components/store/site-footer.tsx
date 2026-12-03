import Link from "next/link";
import {
  AsterMark,
  ClockIcon,
  MailIcon,
  MapPinIcon,
  WhatsAppIcon,
} from "@/components/icons";
import type { Category, Settings } from "@/lib/types";

type SiteFooterProps = {
  settings: Settings;
  categories: Category[];
};

function socialUrl(kind: "instagram" | "facebook" | "tiktok", value: string): string {
  if (!value) return "";
  if (/^https?:\/\//i.test(value)) return value;
  const handle = value.replace(/^@/, "");
  if (kind === "instagram") return `https://instagram.com/${handle}`;
  if (kind === "facebook") return `https://facebook.com/${handle}`;
  return `https://tiktok.com/@${handle}`;
}

function whatsappUrl(value: string): string {
  const digits = value.replace(/[^\d]/g, "");
  return digits ? `https://wa.me/${digits}` : "";
}

export function SiteFooter({ settings, categories }: SiteFooterProps) {
  const year = new Date().getFullYear();
  const instagram = socialUrl("instagram", settings.instagram);
  const facebook = socialUrl("facebook", settings.facebook);
  const tiktok = socialUrl("tiktok", settings.tiktok);
  const whatsapp = whatsappUrl(settings.whatsapp);

  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div className="footer-brand">
            <Link href="/stores/ink-and-press" className="brand">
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
            <p className="footer-about">
              {settings.tagline}. Thoughtful print, design and signage, made for
              brands that want to be noticed.
            </p>
            {instagram || facebook || tiktok ? (
              <div className="footer-social">
                {instagram ? (
                  <a href={instagram} target="_blank" rel="noreferrer">
                    Instagram
                  </a>
                ) : null}
                {facebook ? (
                  <a href={facebook} target="_blank" rel="noreferrer">
                    Facebook
                  </a>
                ) : null}
                {tiktok ? (
                  <a href={tiktok} target="_blank" rel="noreferrer">
                    TikTok
                  </a>
                ) : null}
              </div>
            ) : null}
          </div>

          <div className="footer-col">
            <h3>What we make</h3>
            <ul>
              <li>
                <Link href="/stores/ink-and-press#shop">All services</Link>
              </li>
              {categories.map((category) => (
                <li key={category.id}>
                  <Link href={`/stores/ink-and-press#category-${encodeURIComponent(category.slug)}`}>
                    {category.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="footer-col">
            <h3>Help</h3>
            <ul>
              <li>
                <Link href="/contact">Request a quote</Link>
              </li>
              <li>
                <Link href="/orders">Track an order</Link>
              </li>
              <li>
                <Link href="/about">About the studio</Link>
              </li>
              <li>
                <Link href="/cart">Your bag</Link>
              </li>
              <li>
                <Link href="/admin">Owner login</Link>
              </li>
            </ul>
          </div>

          <div className="footer-col">
            <h3>Get in touch</h3>
            <p className="footer-contact">
              <a href={`mailto:${settings.contact_email}`}>
                <MailIcon
                  style={{
                    width: 14,
                    height: 14,
                    display: "inline",
                    verticalAlign: "-2px",
                    marginRight: 6,
                  }}
                />
                {settings.contact_email}
              </a>
              {settings.phone ? (
                <>
                  <br />
                  <a href={`tel:${settings.phone.replace(/\s/g, "")}`}>
                    {settings.phone}
                  </a>
                </>
              ) : null}
              {whatsapp ? (
                <>
                  <br />
                  <a href={whatsapp} target="_blank" rel="noreferrer">
                    <WhatsAppIcon
                      style={{
                        width: 14,
                        height: 14,
                        display: "inline",
                        verticalAlign: "-2px",
                        marginRight: 6,
                      }}
                    />
                    WhatsApp us
                  </a>
                </>
              ) : null}
              {settings.address ? (
                <>
                  <br />
                  <span className="footer-address">
                    <MapPinIcon
                      style={{
                        width: 14,
                        height: 14,
                        display: "inline",
                        verticalAlign: "-2px",
                        marginRight: 6,
                      }}
                    />
                    {settings.address}
                  </span>
                </>
              ) : null}
              {settings.business_hours ? (
                <>
                  <br />
                  <span className="footer-address">
                    <ClockIcon
                      style={{
                        width: 14,
                        height: 14,
                        display: "inline",
                        verticalAlign: "-2px",
                        marginRight: 6,
                      }}
                    />
                    {settings.business_hours}
                  </span>
                </>
              ) : null}
            </p>
          </div>
        </div>

        <div className="footer-bottom">
          <span>
            &copy; {year} {settings.store_name}. All rights reserved.
          </span>
          <span>
            {settings.brand_tag || "Print & design studio"}.{" "}
            <Link href="/admin">Studio access</Link>
          </span>
        </div>
      </div>
    </footer>
  );
}
