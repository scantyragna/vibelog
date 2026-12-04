import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRightIcon,
  CheckCircleIcon,
  ClockIcon,
  MailIcon,
  MapPinIcon,
  PrinterIcon,
  SparkleIcon,
  WhatsAppIcon,
} from "@/components/icons";
import { InquiryForm } from "@/components/store/inquiry-form";
import { getDb, toPlainRows } from "@/lib/db";
import { getInquiryByReference } from "@/lib/inquiries";
import { getSettings } from "@/lib/settings";
import type { Category, Product } from "@/lib/types";
import { firstParam } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Get a quote",
};

type ContactPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function whatsappUrl(value: string): string {
  const digits = value.replace(/[^\d]/g, "");
  return digits ? `https://wa.me/${digits}` : "";
}

export default async function ContactPage({ searchParams }: ContactPageProps) {
  const params = await searchParams;
  const sentReference = firstParam(params.sent).trim();
  const productSlug = firstParam(params.product).trim();
  const categorySlug = firstParam(params.category).trim();

  const db = getDb();
  const settings = await getSettings();
  const categories = toPlainRows(
    await db.prepare("SELECT * FROM categories ORDER BY sort_order ASC, name ASC")
      .all() as unknown as Category[]
  );
  const products = toPlainRows(
    await db.prepare(
      `SELECT id, name, category_id, slug
       FROM products
       WHERE published = 1
       ORDER BY featured DESC, name ASC`
    ).all() as unknown as Pick<Product, "id" | "name" | "category_id" | "slug">[]
  );

  const selectedProduct = products.find((product) => product.slug === productSlug);
  const selectedCategory = categories.find(
    (category) => category.slug === categorySlug
  );

  const defaultProductId = selectedProduct ? String(selectedProduct.id) : "";
  const defaultCategoryId = selectedProduct?.category_id
    ? String(selectedProduct.category_id)
    : selectedCategory
      ? String(selectedCategory.id)
      : "";

  const sentInquiry =
    sentReference && sentReference !== "received"
      ? await getInquiryByReference(sentReference)
      : undefined;

  const whatsapp = whatsappUrl(settings.whatsapp);

  return (
    <>
      <section className="page-intro">
        <div className="container">
          <p className="eyebrow">Custom work & quotes</p>
          <h1>Tell us what you are making.</h1>
          <p>
            A rough idea is enough. Send the quantity, deadline and any artwork
            you have, and we will come back with a clear quote and production
            plan.
          </p>
        </div>
      </section>

      <div className="container section">
        {sentReference ? (
          <div className="success-panel">
            <span className="success-panel-mark">
              <CheckCircleIcon />
            </span>
            <div>
              <p className="eyebrow">Brief received</p>
              <h2>Thanks — your brief is with the studio.</h2>
              <p>
                We will reply to the email you provided within one business day.
                {sentInquiry ? (
                  <>
                    {" "}
                    Your reference is <strong>{sentInquiry.reference}</strong>
                    {sentInquiry.product_name
                      ? ` for ${sentInquiry.product_name}`
                      : sentInquiry.category_name
                        ? ` for ${sentInquiry.category_name}`
                        : ""}.
                  </>
                ) : null}
              </p>
              <div className="hero-actions" style={{ marginTop: 18 }}>
                <Link href="/stores/ink-and-press#shop" className="btn btn-primary">
                  Browse the services
                  <ArrowRightIcon />
                </Link>
                <Link href="/contact" className="btn btn-secondary">
                  Send another brief
                </Link>
              </div>
            </div>
          </div>
        ) : null}

        <div className="contact-layout" id="quote">
          <div>
            <div className="section-head compact">
              <div>
                <p className="eyebrow">Start a project</p>
                <h2>
                  {selectedProduct
                    ? `Ask about ${selectedProduct.name}`
                    : "Request a quote"}
                </h2>
              </div>
              <p>
                The more detail you share, the more accurate the quote. Artwork
                files can follow by email.
              </p>
            </div>

            <InquiryForm
              categories={categories}
              products={products}
              defaultCategoryId={defaultCategoryId}
              defaultProductId={defaultProductId}
            />
          </div>

          <aside className="contact-aside">
            <section className="panel">
              <div className="panel-head">
                <h2>Talk to a person</h2>
              </div>
              <div className="panel-body contact-details">
                <a href={`mailto:${settings.contact_email}`}>
                  <MailIcon />
                  <span>
                    <strong>Email</strong>
                    {settings.contact_email}
                  </span>
                </a>
                {settings.phone ? (
                  <a href={`tel:${settings.phone.replace(/\s/g, "")}`}>
                    <PrinterIcon />
                    <span>
                      <strong>Phone</strong>
                      {settings.phone}
                    </span>
                  </a>
                ) : null}
                {whatsapp ? (
                  <a href={whatsapp} target="_blank" rel="noreferrer">
                    <WhatsAppIcon />
                    <span>
                      <strong>WhatsApp</strong>
                      Message the studio
                    </span>
                  </a>
                ) : null}
                {settings.address ? (
                  <div className="contact-detail-static">
                    <MapPinIcon />
                    <span>
                      <strong>Studio</strong>
                      {settings.address}
                    </span>
                  </div>
                ) : null}
                {settings.business_hours ? (
                  <div className="contact-detail-static">
                    <ClockIcon />
                    <span>
                      <strong>Hours</strong>
                      {settings.business_hours}
                    </span>
                  </div>
                ) : null}
              </div>
            </section>

            <section className="panel">
              <div className="panel-head">
                <h2>What to include</h2>
              </div>
              <div className="panel-body">
                <ul className="contact-list">
                  <li>
                    <SparkleIcon />
                    The service, size and quantity you have in mind.
                  </li>
                  <li>
                    <SparkleIcon />
                    Your deadline, even if it is flexible.
                  </li>
                  <li>
                    <SparkleIcon />
                    Any artwork, references or brand files you already have.
                  </li>
                  <li>
                    <SparkleIcon />
                    Where the finished work needs to go.
                  </li>
                </ul>
              </div>
            </section>

            <div className="shipping-note">
              <ClockIcon />
              <span>
                {settings.turnaround_note ||
                  "Most work is ready in 2–5 business days. Ask about rush options."}
              </span>
            </div>
          </aside>
        </div>
      </div>
    </>
  );
}
