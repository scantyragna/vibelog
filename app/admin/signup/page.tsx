import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AsterMark, SparkleIcon } from "@/components/icons";
import { SignupForm } from "@/components/admin/signup-form";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Create account" };

export default async function SignupPage() {
  const user = await getCurrentUser();
  if (user) redirect("/admin");

  return (
    <div className="login-page">
      <aside className="login-visual">
        <Link href="/" className="brand">
          <span className="brand-mark"><AsterMark /></span>
          <span className="brand-text"><span className="brand-name">Vibelogue</span><span className="brand-tag">Commerce workspace</span></span>
        </Link>
        <div className="login-quote">
          <p className="eyebrow">Store setup</p>
          <h2>First, the details. Then <em>a draft.</em></h2>
          <p>Answer a few questions about your business. Groq drafts storefront copy, a color direction, and page order for you to review.</p>
        </div>
        <div className="login-visual-foot"><SparkleIcon /> Your draft stays yours to review.</div>
      </aside>
      <main className="login-form-side">
        <div className="login-card">
          <SignupForm />
          <p style={{ marginTop: 18, fontSize: "0.82rem", color: "var(--muted)" }}>
            Already have an account? <Link href="/admin/login" style={{ color: "var(--moss)", fontWeight: 700 }}>Sign in</Link>
          </p>
        </div>
      </main>
    </div>
  );
}
