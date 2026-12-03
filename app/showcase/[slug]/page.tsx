import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRightIcon, AsterMark } from "@/components/icons";
import { PlatformHeader } from "@/components/platform/platform-header";
import { getDemoStore } from "@/lib/platform-demo";
import { getStoreThemeStyle } from "@/lib/theme";

type ShowcasePageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({
  params,
}: ShowcasePageProps): Promise<Metadata> {
  const { slug } = await params;
  const store = getDemoStore(slug);
  return {
    title: {
      absolute: store ? `${store.name} — design sample` : "Store design sample",
    },
    description: store?.description ?? "A fictional storefront design sample.",
  };
}

export default async function ShowcasePage({ params }: ShowcasePageProps) {
  const { slug } = await params;
  const store = getDemoStore(slug);
  if (!store) notFound();

  return (
    <div className={`showcase-page showcase-${store.industry}`}>
      <PlatformHeader compact />
      <main>
        <div className="showcase-disclaimer">
          <span>FICTIONAL DESIGN SAMPLE</span>
          <span>Products, prices and business details are illustrative.</span>
        </div>
        <section
          className="showcase-store"
          style={getStoreThemeStyle(store.primary, store.accent, store.industry)}
        >
          <header className="showcase-store-header">
            <Link href={`/showcase/${store.slug}`} className="showcase-store-logo">
              <AsterMark />
              <span>{store.name}<small>{store.descriptor}</small></span>
            </Link>
            <nav aria-label={`${store.name} sample navigation`}>
              <a href="#sample-products">Explore</a>
              <span>Visit us</span>
              <button type="button" disabled aria-label="Shopping bag unavailable in this design sample">
                Bag <b>0</b>
              </button>
            </nav>
          </header>

          <div className="showcase-store-hero">
            <div className="showcase-store-copy">
              <p>{store.industryLabel} · {store.descriptor}</p>
              <h1>{store.headline}</h1>
              <span>{store.description}</span>
              <a href="#sample-products" className="showcase-store-cta">
                A look at what we do <ArrowRightIcon />
              </a>
            </div>
            <div className={`showcase-store-art showcase-art-${store.industry}`}>
              <img src={store.image} alt={store.imageAlt} />
              <span className="showcase-art-label">{store.descriptor}</span>
            </div>
          </div>

          <section className="showcase-products" id="sample-products">
            <div className="showcase-products-heading">
              <div><h2>A few things to get started.</h2></div>
              <span>Sample catalogue</span>
            </div>
            <div className="showcase-product-grid">
              {store.products.map((product, index) => (
                <article className="showcase-product" key={product.name} data-reveal="sample-product">
                  <div className={`showcase-product-art showcase-product-art-${index + 1}`}>
                    <img
                      src={product.image}
                      alt={product.imageAlt}
                      loading="lazy"
                    />
                  </div>
                  <div className="showcase-product-info">
                    <div><h3>{product.name}</h3><span>{product.detail}</span></div>
                    <b>{product.price}</b>
                  </div>
                </article>
              ))}
            </div>
          </section>
          <footer className="showcase-store-footer">
            <AsterMark />
            <span>A fictional storefront sample from Vibelogue.</span>
            <span>Not a live shop · Ordering is disabled</span>
          </footer>
        </section>

        <section className="showcase-next">
          <div>
            <h2>More ways to make it yours.</h2>
          </div>
          <div>
            <Link href="/#examples" className="platform-button platform-button-outline">
              Browse all samples
            </Link>
            <Link href="/platform/dashboard" className="platform-text-link">
              See the owner dashboard <ArrowRightIcon />
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
