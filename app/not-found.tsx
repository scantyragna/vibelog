import Link from "next/link";
import { AsterMark } from "@/components/icons";

export default function NotFound() {
  return (
    <div className="not-found">
      <div
        className="brand-mark"
        style={{ margin: "0 auto 20px", width: 52, height: 52 }}
      >
        <AsterMark />
      </div>
      <p className="eyebrow">404</p>
      <h1>This page has wandered off.</h1>
      <p>
        The page you were looking for doesn&apos;t exist, or the link may have
        changed. Let&apos;s get you back to something good.
      </p>
      <div className="hero-actions" style={{ justifyContent: "center" }}>
        <Link href="/" className="btn btn-primary">
          Back to the shop
        </Link>
        <Link href="/orders" className="btn btn-secondary">
          Track an order
        </Link>
      </div>
    </div>
  );
}
