import type { Metadata } from "next";
import Link from "next/link";
import {
  AsterMark,
  ArrowRightIcon,
  BagIcon,
  PackageIcon,
  SettingsIcon,
  SparkleIcon,
} from "@/components/icons";
import { OwnerWorkspacePreview } from "@/components/platform/owner-workspace-preview";
import { PlatformHeader } from "@/components/platform/platform-header";
import { StorePreviewCard } from "@/components/platform/store-preview-card";
import styles from "@/components/platform/platform-showcase.module.css";
import {
  DEMO_STORES,
  FEATURED_DEMO_STORE,
} from "@/lib/platform-demo";

export const metadata: Metadata = {
  title: "Vibelogue — your online shop, in one place",
  description:
    "Create a branded online shop for your African small business, then manage your products and order requests from one Vibelogue workspace.",
};

export default function PlatformHomePage() {
  const featuredStore = FEATURED_DEMO_STORE;

  return (
    <div className={styles.home}>
      <PlatformHeader />

      <main>
        <section className={styles.hero}>
          <div className={styles.heroInner}>
            <div className={styles.heroCopy}>
              <h1 className={styles.heroTitle}>
                Your shop,
                <br />
                online.
                <span className={styles.heroAccent}>
                  Your business,
                  <br />
                  in one place.
                </span>
              </h1>
              <p className={styles.heroLead}>
                <strong>Vibelogue is the platform.</strong> You create a
                storefront for your business, add your products, and manage
                incoming orders from your own workspace—without building a
                separate website.
              </p>
              <div className={styles.heroActions}>
                <Link href="/admin/signup" className={styles.primaryButton}>
                  Create your store <ArrowRightIcon />
                </Link>
                <Link href="#examples" className={styles.secondaryButton}>
                  See sample shops
                </Link>
              </div>
              <p className={styles.heroPromise}>
                <span className={styles.heroPromiseMark}>
                  <SparkleIcon />
                </span>
                Made for African small businesses and the people behind them.
              </p>
            </div>

            <div
              className={styles.heroVisual}
              data-reveal="hero"
              aria-label="Fictional example showing a customer storefront and its owner's workspace"
            >
              <div className={styles.storeWindow}>
                <div className={styles.windowBar}>
                  <span className={styles.windowDots} aria-hidden="true">
                    <i />
                    <i />
                    <i />
                  </span>
                  <span>{featuredStore.name}</span>
                  <span className={styles.windowLabel}>Store preview</span>
                </div>
                <div className={styles.storePhoto}>
                  <img
                    src={featuredStore.image}
                    alt={featuredStore.imageAlt}
                  />
                  <span className={styles.storePhotoTag}>Fictional example</span>
                </div>
                <div className={styles.storeWindowBody}>
                  <div className={styles.storeNameRow}>
                    <strong className={styles.storeName}>
                      {featuredStore.name}
                    </strong>
                    <span className={styles.samplePill}>Sample shop</span>
                  </div>
                  <p className={styles.storeHeadline}>
                    {featuredStore.headline}
                  </p>
                  <div className={styles.heroProductList}>
                    {featuredStore.products.slice(0, 2).map((product) => (
                      <div className={styles.heroProductRow} key={product.name}>
                        <span className={styles.heroProductName}>
                          {product.name}
                        </span>
                        <span className={styles.heroProductPrice}>
                          {product.price}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className={styles.ownerPop}>
                <div className={styles.ownerPopHeader}>
                  <div>
                    <span className={styles.ownerLabel}>Owner workspace</span>
                    <strong>{featuredStore.name}</strong>
                  </div>
                  <span className={styles.ownerTag}>Sample data</span>
                </div>
                <div className={styles.ownerOrder}>
                  <span className={styles.ownerOrderIcon}>
                    <BagIcon />
                  </span>
                  <span className={styles.ownerOrderText}>
                    <strong>New order request</strong>
                    <small>Country sourdough · 1 item</small>
                  </span>
                  <span className={styles.ownerPrice}>GH₵45</span>
                </div>
              </div>
              <span className={styles.heroVisualNote}>
                One business · two views
              </span>
            </div>
          </div>
        </section>

        <section className={styles.capabilityBand} aria-label="Platform tools">
          <div className={styles.capabilityInner}>
            <span className={styles.capabilityLead}>
              The useful parts of running a shop, together
            </span>
            <div className={styles.capabilities}>
              <span className={styles.capabilityItem}>Storefront</span>
              <span className={styles.capabilityItem}>Catalogue</span>
              <span className={styles.capabilityItem}>Order requests</span>
              <span className={styles.capabilityItem}>Store settings</span>
            </div>
          </div>
        </section>

        <section className={`${styles.section} ${styles.examplesSection}`} id="examples">
          <div className={styles.sectionInner}>
            <div className={styles.sectionHeader}>
              <h2 className={styles.sectionTitle}>
                A storefront that feels like your business.
              </h2>
              <p className={styles.sectionCopy}>
                A bakery, a homewares shop, a beauty studio. These fictional
                examples show how a Vibelogue storefront can put a business,
                its products, and its prices in view.
              </p>
            </div>

            <div className={styles.storeGrid}>
              {DEMO_STORES.map((store) => (
                <StorePreviewCard key={store.slug} store={store} />
              ))}
            </div>
            <p className={styles.sampleDisclosure}>
              Sample businesses, product names, prices, orders, and customer
              details are fictional. Photos are illustrative; example prices
              are shown in Ghana cedis (GH₵).
            </p>
          </div>
        </section>

        <section className={`${styles.section} ${styles.workspaceSection}`} id="workspace">
          <div className={styles.sectionInner}>
            <div className={styles.workspaceIntro}>
              <div className={styles.workspaceIntroText}>
                <h2>
                  Their customers see a shop. Owners see what needs doing.
                </h2>
                <p>
                  Each business has its own Vibelogue workspace for managing
                  its catalogue, order requests, and store details. This is one
                  fictional owner’s view—not a dashboard combining different
                  businesses.
                </p>
                <div className={styles.workspaceFeatureList}>
                  <div className={styles.workspaceFeature}>
                    <span className={styles.featureMark}><PackageIcon /></span>
                    Add products, photos, and prices.
                  </div>
                  <div className={styles.workspaceFeature}>
                    <span className={styles.featureMark}><BagIcon /></span>
                    Review requests from your customers.
                  </div>
                  <div className={styles.workspaceFeature}>
                    <span className={styles.featureMark}><SettingsIcon /></span>
                    Keep your storefront details up to date.
                  </div>
                </div>
                <div className={styles.workspaceActions}>
                  <Link href="/platform/dashboard" className={styles.secondaryButton}>
                    Explore the workspace preview <ArrowRightIcon />
                  </Link>
                </div>
              </div>
              <OwnerWorkspacePreview />
            </div>
          </div>
        </section>

        <section className={`${styles.section} ${styles.stepsSection}`} id="how-it-works">
          <div className={styles.sectionInner}>
            <div className={styles.stepsHeading}>
              <h2 className={styles.sectionTitle}>
                From your catalogue to a shop you can share.
              </h2>
              <p>
                Vibelogue hosts the storefront and the workspace. You bring
                your business details, product information, and photos.
              </p>
            </div>
            <ol className={styles.stepsGrid}>
              <li className={styles.stepItem}>
                <span className={styles.stepAccent} />
                <h3 className={styles.stepTitle}>Set up your store</h3>
                <p>
                  Add your business name and details, then shape a storefront
                  that feels like yours.
                </p>
              </li>
              <li className={styles.stepItem}>
                <span className={styles.stepAccent} />
                <h3 className={styles.stepTitle}>Add your catalogue</h3>
                <p>
                  List your products or services with the descriptions, photos,
                  and prices your customers need.
                </p>
              </li>
              <li className={styles.stepItem}>
                <span className={styles.stepAccent} />
                <h3 className={styles.stepTitle}>Share your shop</h3>
                <p>
                  Customers browse your storefront and can send an order
                  request. Online payment is not collected yet.
                </p>
              </li>
            </ol>
          </div>
        </section>

        <section className={styles.finalCta}>
          <div className={`${styles.sectionInner} ${styles.finalCtaInner}`}>
            <div>
              <h2>Give your business a place of its own online.</h2>
              <p>
                Start with your store details, then build a catalogue that
                customers can browse.
              </p>
            </div>
            <Link href="/admin/signup" className={styles.primaryButton}>
              Create your store <ArrowRightIcon />
            </Link>
          </div>
        </section>
      </main>

      <footer className={styles.footer}>
        <div className={styles.footerInner}>
          <Link href="/" className={styles.footerBrand}>
            <AsterMark /> Vibelogue
          </Link>
          <span className={styles.footerNote}>
            One platform for independent online shops.
          </span>
          <nav className={styles.footerLinks} aria-label="Footer navigation">
            <Link href="/#examples">Sample shops</Link>
            <Link href="/platform/dashboard">Workspace preview</Link>
            <Link href="/admin/login">Sign in</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
