import Link from "next/link";
import { getDb, toPlainRows } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { getSettings } from "@/lib/settings";
import type {
  CategoryWithCount,
  ProductWithCategory,
} from "@/lib/types";
import { firstParam } from "@/lib/utils";
import {
  ArrowRightIcon,
  AsterMark,
  MailIcon,
  PaletteIcon,
  PenToolIcon,
  PrinterIcon,
  SearchIcon,
  SparkleIcon,
  TruckIcon,
} from "@/components/icons";
import { FlashMessage } from "@/components/flash-message";
import { ProductCard } from "@/components/store/product-card";

const STORE_HOME = "/stores/ink-and-press";

type HomePageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const STEPS = [
  {
    number: "01",
    title: "Brief",
    text: "Tell us what you need, the quantity and your deadline. Share artwork if you have it.",
  },
  {
    number: "02",
    title: "Proof",
    text: "We check the files, flag anything that will not print cleanly and send a digital proof.",
  },
  {
    number: "03",
    title: "Press",
    text: "Your job is printed, finished and checked by hand before it leaves the studio.",
  },
  {
    number: "04",
    title: "Deliver",
    text: "Collect from the studio or have everything delivered, packed and ready to use.",
  },
];

export default async function HomePage({ searchParams }: HomePageProps) {
  const params = await searchParams;
  const query = firstParam(params.q).trim();
  const added = firstParam(params.added);
  const error = firstParam(params.error);

  const db = getDb();
  const settings = await getSettings();

  const categories = toPlainRows(
    await db.prepare(
      `SELECT c.*, COUNT(p.id) AS product_count
       FROM categories c
       LEFT JOIN products p ON p.category_id = c.id AND p.published = 1
       GROUP BY c.id
       ORDER BY c.sort_order ASC, c.name ASC`
    ).all() as unknown as CategoryWithCount[]
  );

  const conditions = ["p.published = 1"];
  const queryParams: string[] = [];

  if (query) {
    conditions.push("(p.name LIKE ? OR p.description LIKE ? OR p.sku LIKE ?)");
    const like = `%${query}%`;
    queryParams.push(like, like, like);
  }

  const products = toPlainRows(
    await db.prepare(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       WHERE ${conditions.join(" AND ")}
       ORDER BY p.featured DESC, p.created_at DESC, p.id DESC`
    ).all(...queryParams) as unknown as ProductWithCategory[]
  );

  const publishedCount = await db
    .prepare("SELECT COUNT(*) AS count FROM products WHERE published = 1")
    .get() as { count: number };

  const grouped = categories.map((category) => ({
    category,
    products: products.filter((product) => product.category_id === category.id),
  }));

  const knownCategoryIds = new Set(categories.map((category) => category.id));
  const uncategorised = products.filter(
    (product) => !product.category_id || !knownCategoryIds.has(product.category_id)
  );

  const threshold = Number(settings.free_shipping_threshold_cents);
  const freeShippingNote =
    threshold > 0
      ? `Free delivery over ${formatMoney(threshold, settings.currency)}`
      : "Delivery arranged with every order";

  return (
    <>
      <section className="hero">
        <div className="container hero-grid">
          <div className="hero-copy">
            <p className="eyebrow">Print · Design · Signage</p>
            <h1>{settings.hero_title}</h1>
            <p className="hero-lead">{settings.hero_text}</p>

            <div className="hero-actions">
              <Link href="#shop" className="btn btn-primary">
                Browse what we make
                <ArrowRightIcon />
              </Link>
              <Link href="/contact" className="btn btn-secondary">
                Start a project
              </Link>
            </div>

            <div className="hero-meta">
              <span>
                <TruckIcon />
                {freeShippingNote}
              </span>
              <span>
                <PrinterIcon />
                DTF, banners & print
              </span>
              <span>
                <PaletteIcon />
                In-house design support
              </span>
            </div>
          </div>

          <div className="hero-visual">
            <div className="hero-frame">
              <img
                src="/images/hero.svg"
                alt={`A still life of print work from ${settings.store_name}`}
              />
            </div>
            <div className="hero-note">
              <span className="hero-note-mark">
                <AsterMark />
              </span>
              <div>
                <strong>{Number(publishedCount.count)} ways to make an impression</strong>
                From one-off prints to full brand and signage runs.
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="trust-strip">
        <div className="container trust-grid">
          <div className="trust-item">
            <PrinterIcon />
            <div>
              <strong>Made in the studio</strong>
              DTF, large format and fine art under one roof.
            </div>
          </div>
          <div className="trust-item">
            <PenToolIcon />
            <div>
              <strong>Design help included</strong>
              We can tidy artwork, build a proof or design it from scratch.
            </div>
          </div>
          <div className="trust-item">
            <SparkleIcon />
            <div>
              <strong>Honest turnaround</strong>
              Clear production times, checked by a real person.
            </div>
          </div>
        </div>
      </section>

      <div className="container">
        {added ? (
          <FlashMessage
            className="store-flash"
            message="Added to your bag. We will confirm artwork before production."
          />
        ) : null}
        {error ? (
          <FlashMessage className="store-flash" message={error} tone="error" />
        ) : null}
      </div>

      <section className="category-nav" id="services">
        <div className="container">
          <div className="category-nav-inner">
            <span className="category-nav-label">Jump to</span>
            <div className="category-chips">
              {categories.map((category) => (
                <Link
                  key={category.id}
                  href={`#category-${category.slug}`}
                  className="chip"
                >
                  {category.name}
                  <span className="chip-count">{Number(category.product_count)}</span>
                </Link>
              ))}
            </div>
            <Link href="/contact" className="category-nav-quote">
              Custom quote
              <ArrowRightIcon />
            </Link>
          </div>
        </div>
      </section>

      <section className="section catalogue" id="shop">
        <div className="container">
          <div className="catalogue-toolbar">
            <form action={STORE_HOME} method="get" className="search-form">
              <div className="search-input-wrap">
                <SearchIcon />
                <input
                  type="search"
                  name="q"
                  className="input"
                  placeholder="Search print, design or signage"
                  defaultValue={query}
                  aria-label="Search services"
                />
              </div>
              <button type="submit" className="btn btn-secondary btn-sm">
                Search
              </button>
            </form>

            <div className="toolbar-right">
              <span className="result-count">
                {products.length} {products.length === 1 ? "service" : "services"}
                {query ? ` for "${query}"` : ""}
              </span>
              {query ? (
                <Link href={`${STORE_HOME}#shop`} className="btn btn-ghost btn-sm">
                  Clear search
                </Link>
              ) : null}
            </div>
          </div>

          {query ? (
            <div className="category-block" style={{ marginTop: 30 }}>
              <div className="category-block-head">
                <div className="category-index">*</div>
                <div>
                  <p className="eyebrow">Search results</p>
                  <h2>{query}</h2>
                  <p>
                    Everything in the studio that matches your search. Need
                    something different? Send us a brief.
                  </p>
                </div>
                <Link href="/contact" className="btn btn-secondary btn-sm">
                  Ask about a custom job
                </Link>
              </div>

              {products.length > 0 ? (
                <div className="product-grid">
                  {products.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      currency={settings.currency}
                      returnTo={`${STORE_HOME}?q=${encodeURIComponent(query)}#shop`}
                    />
                  ))}
                </div>
              ) : (
                <div className="empty-state">
                  <SearchIcon />
                  <h3>Nothing matched that search</h3>
                  <p>
                    Try a different word, browse the categories below, or tell us
                    what you need and we will quote it.
                  </p>
                  <Link href="/contact" className="btn btn-primary">
                    Request a quote
                  </Link>
                </div>
              )}
            </div>
          ) : (
            <div className="category-sections">
              {grouped.map(({ category, products: categoryProducts }, index) => (
                <section
                  className="category-block"
                  id={`category-${category.slug}`}
                  key={category.id}
                >
                  <div className="category-block-head">
                    <div className="category-index">
                      {String(index + 1).padStart(2, "0")}
                    </div>
                    <div>
                      <p className="eyebrow">{settings.brand_tag || "What we make"}</p>
                      <h2>{category.name}</h2>
                      <p>{category.description}</p>
                    </div>
                    <Link
                      href={`/contact?category=${encodeURIComponent(category.slug)}`}
                      className="btn btn-secondary btn-sm"
                    >
                      Request a quote
                    </Link>
                  </div>

                  {categoryProducts.length > 0 ? (
                    <div className="product-grid">
                      {categoryProducts.map((product) => (
                        <ProductCard
                          key={product.id}
                          product={product}
                          currency={settings.currency}
                          returnTo={`${STORE_HOME}#category-${category.slug}`}
                        />
                      ))}
                    </div>
                  ) : (
                    <div className="category-empty">
                      <AsterMark />
                      <div>
                        <h3>New work is on the press</h3>
                        <p>
                          This category is being refreshed. Tell us what you need
                          and we will quote it directly.
                        </p>
                      </div>
                      <Link href="/contact" className="btn btn-primary btn-sm">
                        Start a project
                      </Link>
                    </div>
                  )}
                </section>
              ))}

              {uncategorised.length > 0 ? (
                <section className="category-block">
                  <div className="category-block-head">
                    <div className="category-index">+</div>
                    <div>
                      <p className="eyebrow">Also in the studio</p>
                      <h2>More from the press</h2>
                      <p>Additional services and one-off print work.</p>
                    </div>
                    <Link href="/contact" className="btn btn-secondary btn-sm">
                      Ask us
                    </Link>
                  </div>
                  <div className="product-grid">
                    {uncategorised.map((product) => (
                      <ProductCard
                        key={product.id}
                        product={product}
                        currency={settings.currency}
                        returnTo={`${STORE_HOME}#shop`}
                      />
                    ))}
                  </div>
                </section>
              ) : null}
            </div>
          )}
        </div>
      </section>

      <section className="editorial">
        <div className="container editorial-grid">
          <div>
            <p className="eyebrow eyebrow-light">How it works</p>
            <h2>From rough idea to finished piece.</h2>
            <p>
              We keep the process simple and visible. You will always know what
              stage your job is at, and a real person checks the details before
              anything goes on press.
            </p>
            <Link href="/contact" className="btn btn-light">
              Tell us about your project
              <ArrowRightIcon />
            </Link>
          </div>

          <div className="value-grid">
            {STEPS.map((step) => (
              <div className="value-card" key={step.number}>
                <span className="step-number">{step.number}</span>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="quote-band">
            <div>
              <p className="eyebrow">Custom work</p>
              <h2>Need something that is not on the shelf?</h2>
              <p>
                Packaging, exhibition graphics, a full brand refresh or a rush
                order for the weekend — send the details and we will come back
                with a clear quote and timeline.
              </p>
            </div>
            <div className="quote-band-actions">
              <Link href="/contact" className="btn btn-primary">
                Request a quote
                <ArrowRightIcon />
              </Link>
              <a
                href={`mailto:${settings.contact_email}`}
                className="btn btn-secondary"
              >
                <MailIcon />
                Email the studio
              </a>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
