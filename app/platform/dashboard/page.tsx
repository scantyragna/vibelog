import type { Metadata } from "next";
import Link from "next/link";
import { AsterMark, ArrowRightIcon, ArrowLeftIcon } from "@/components/icons";
import { OwnerWorkspacePreview } from "@/components/platform/owner-workspace-preview";
import styles from "@/components/platform/platform-showcase.module.css";

export const metadata: Metadata = {
  title: { absolute: "Owner workspace preview — Vibelogue" },
  description:
    "Explore a fictional example of one small business owner managing one Vibelogue storefront.",
};

export default function PlatformDashboardPage() {
  return (
    <div className={styles.dashboardPage}>
      <header className={styles.dashboardTopbar}>
        <div className={styles.dashboardTopInner}>
          <Link href="/" className={styles.brand}>
            <span className={styles.brandMark}><AsterMark /></span>
            <span className={styles.brandWords}>
              <strong>Vibelogue</strong>
              <small>OWNER WORKSPACE PREVIEW · SAMPLE</small>
            </span>
          </Link>
          <Link href="/" className={styles.backLink}>
            <ArrowLeftIcon />
            Back to Vibelogue
          </Link>
        </div>
      </header>

      <main className={styles.dashboardMain}>
        <div className={styles.dashboardIntro}>
          <div>
            <h1>One business. One owner workspace.</h1>
            <p>
              This fictional bakery example shows the private tools behind a
              customer-facing shop: products, prices, and incoming order
              requests.
            </p>
          </div>
        </div>

        <OwnerWorkspacePreview />
        <p className={styles.dashboardNote}>
          All business names, product details, prices, orders, and customer
          names here are illustrative. This preview shows one store owner, not
          a combined platform dashboard. Order requests do not collect online
          payment.
        </p>

        <div className={styles.dashboardCta}>
          <div>
            <strong>Make a workspace for your own business.</strong>
            <span>Create a store, add your catalogue, and manage it in Vibelogue.</span>
          </div>
          <Link href="/admin/signup" className={styles.primaryButton}>
            Create your store <ArrowRightIcon />
          </Link>
        </div>
      </main>
    </div>
  );
}
