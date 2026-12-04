import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRightIcon,
  CheckIcon,
  MailIcon,
  PaletteIcon,
  PrinterIcon,
  SparkleIcon,
} from "@/components/icons";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = {
  title: "About the studio",
};

export default async function AboutPage() {
  const settings = await getSettings();

  return (
    <>
      <section className="page-intro">
        <div className="container">
          <p className="eyebrow">About the studio</p>
          <h1>Good print should feel considered.</h1>
          <p>
            {settings.store_name} is a print and design studio for people who
            care how their work shows up in the world — on a shirt, a wall, a
            shopfront or a parcel.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container about-grid">
          <div className="about-copy">
            {settings.about_text
              .split(/\n{2,}/)
              .filter(Boolean)
              .map((paragraph, index) => (
                <p key={index}>{paragraph}</p>
              ))}
            <p>
              We work across DTF and apparel, large-format banners, business
              print, fine art and identity design. That range means we can take a
              project from a rough idea to a finished, install-ready piece
              without passing you between suppliers.
            </p>
            <p>
              Every job gets a human check. We look at the artwork, the colour,
              the material and the deadline before anything goes on press. If
              something will not work, we will tell you early and suggest a
              better route.
            </p>

            <div className="hero-actions">
              <Link href="/stores/ink-and-press#shop" className="btn btn-primary">
                Browse the services
                <ArrowRightIcon />
              </Link>
              <Link href="/contact" className="btn btn-secondary">
                <MailIcon />
                Start a project
              </Link>
            </div>
          </div>

          <aside className="about-side">
            <p className="eyebrow">What we bring</p>
            <h2
              style={{
                fontFamily: "var(--serif)",
                fontWeight: 500,
                marginTop: 8,
              }}
            >
              One studio, from proof to press.
            </h2>
            <ul className="about-list" style={{ marginTop: 20 }}>
              <li>
                <PrinterIcon />
                <span>
                  <strong>Production under one roof</strong> for DTF, large
                  format, business print and fine art.
                </span>
              </li>
              <li>
                <PaletteIcon />
                <span>
                  <strong>Design support</strong> when artwork is not quite
                  ready, or does not exist yet.
                </span>
              </li>
              <li>
                <CheckIcon />
                <span>
                  <strong>Proofs before production</strong> so there are no
                  surprises when the box arrives.
                </span>
              </li>
              <li>
                <SparkleIcon />
                <span>
                  <strong>Flexible runs</strong> for one-off pieces, market
                  stalls, teams and full brand rollouts.
                </span>
              </li>
            </ul>
            <div className="shipping-note" style={{ marginTop: 24 }}>
              <MailIcon />
              <span>
                Questions, artwork files or a custom request?{" "}
                <a
                  href={`mailto:${settings.contact_email}`}
                  style={{ textDecoration: "underline" }}
                >
                  {settings.contact_email}
                </a>
                {settings.phone ? ` · ${settings.phone}` : ""}
              </span>
            </div>
          </aside>
        </div>

        <div className="container">
          <div className="about-image">
            <img
              src="/images/hero.svg"
              alt={`A still life of print work from ${settings.store_name}`}
            />
          </div>
        </div>

        <div className="container">
          <div className="process-strip">
            <div>
              <span>01</span>
              <strong>Send the brief</strong>
              <p>Artwork, quantity, deadline and the finish you have in mind.</p>
            </div>
            <div>
              <span>02</span>
              <strong>Approve the proof</strong>
              <p>We check files and send a digital proof for sign-off.</p>
            </div>
            <div>
              <span>03</span>
              <strong>Collect or deliver</strong>
              <p>Your job is finished, packed and ready to use.</p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
