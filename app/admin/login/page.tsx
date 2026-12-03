import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Link from "next/link";
import {
  AsterMark,
  LockIcon,
  SparkleIcon,
} from "@/components/icons";
import { LoginForm } from "@/components/admin/login-form";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Owner login",
};

export default async function AdminLoginPage() {
  const user = await getCurrentUser();
  if (user) redirect("/admin");

  return (
    <div className="login-page">
      <aside className="login-visual">
        <Link href="/" className="brand">
          <span className="brand-mark">
            <AsterMark />
          </span>
          <span className="brand-text">
            <span className="brand-name">Vibelogue</span>
            <span className="brand-tag">Commerce workspace</span>
          </span>
        </Link>

        <div className="login-quote">
          <p className="eyebrow">The owner studio</p>
          <h2>
            Bring the shop into one clear <em>workspace.</em>
          </h2>
          <p>
            Work with your catalogue, customer orders, storefront, and store
            details from one place.
          </p>
        </div>

        <div className="login-visual-foot">
          <SparkleIcon />
Commerce tools for independent businesses.
        </div>
      </aside>

      <main className="login-form-side">
        <div className="login-card">
          <Link href="/" className="brand">
            <span className="brand-mark">
              <AsterMark />
            </span>
            <span className="brand-text">
              <span className="brand-name">Vibelogue</span>
              <span className="brand-tag">Commerce workspace</span>
            </span>
          </Link>

          <p className="eyebrow" style={{ marginBottom: 0 }}>
            <LockIcon
              style={{
                width: 13,
                height: 13,
                display: "inline",
                verticalAlign: "-2px",
                marginRight: 6,
              }}
            />
            Owner access
          </p>

          <LoginForm />
        </div>
      </main>
    </div>
  );
}
