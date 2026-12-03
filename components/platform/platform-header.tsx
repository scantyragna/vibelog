import Link from "next/link";
import { ArrowLeftIcon, AsterMark, ArrowRightIcon } from "@/components/icons";
import styles from "./platform-showcase.module.css";

type PlatformHeaderProps = {
  compact?: boolean;
};

export function PlatformHeader({ compact = false }: PlatformHeaderProps) {
  return (
    <header className={styles.header}>
      <div className={styles.headerInner}>
        <Link href="/" className={styles.brand}>
          <span className={styles.brandMark}>
            <AsterMark />
          </span>
          <span className={styles.brandWords}>
            <strong>Vibelogue</strong>
            <small>Commerce for African small businesses</small>
          </span>
        </Link>

        {compact ? (
          <Link href="/" className={styles.backLink}>
            <ArrowLeftIcon />
            Back to Vibelogue
          </Link>
        ) : (
          <>
            <nav className={styles.nav} aria-label="Platform navigation">
              <Link href="/#how-it-works">How it works</Link>
              <Link href="/#examples">Sample shops</Link>
              <Link href="/platform/dashboard">Workspace preview</Link>
              <Link href="/admin/login">Sign in</Link>
            </nav>
            <Link href="/admin/signup" className={styles.headerCta}>
              Create your store <ArrowRightIcon />
            </Link>
          </>
        )}
      </div>
    </header>
  );
}
