"use client";

import Link from "next/link";
import { useActionState } from "react";
import { loginAction } from "@/app/actions/auth";
import { FlashMessage } from "@/components/flash-message";
import { ArrowLeftIcon, LockIcon } from "@/components/icons";
import { SubmitButton } from "@/components/submit-button";
import type { ActionState } from "@/lib/types";

type LoginFormProps = {
  demoEmail?: string;
  demoPassword?: string;
};

export function LoginForm({ demoEmail, demoPassword }: LoginFormProps) {
  const [state, formAction] = useActionState(loginAction, {} as ActionState);
  const email = state.values?.email ?? demoEmail ?? "";

  return (
    <>
      <p className="eyebrow" style={{ marginBottom: 8 }}>Good to have you here</p>
      <h1>Let’s make today count.</h1>
      <p>Sign in to manage your shop, create campaigns and keep things moving.</p>

      <form action={formAction} className="login-form">
        {state.error ? <FlashMessage message={state.error} tone="error" /> : null}

        <div className="field">
          <label className="label" htmlFor="email">
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            className="input"
            defaultValue={email}
            autoComplete="username"
            placeholder="you@example.com"
          />
        </div>

        <div className="field">
          <label className="label" htmlFor="password">
            Password
          </label>
          <input
            id="password"
            name="password"
            type="password"
            className="input"
            autoComplete="current-password"
            placeholder="Your password"
          />
        </div>

        <SubmitButton className="btn btn-primary btn-block" pendingText="Signing in...">
          <LockIcon />
          Sign in
        </SubmitButton>
      </form>

      {demoEmail && demoPassword ? (
        <div className="login-demo">
          <strong>First time here?</strong> The owner account was created with:
          <br />
          <code>{demoEmail}</code> / <code>{demoPassword}</code>
          <br />
          Change these by setting <code>OWNER_EMAIL</code> and{" "}
          <code>OWNER_PASSWORD</code> before the first run, or update the database.
        </div>
      ) : null}

      <p style={{ marginTop: 18, fontSize: "0.82rem", color: "var(--muted)" }}>
        New here? <Link href="/admin/signup" style={{ color: "var(--moss)", fontWeight: 700 }}>Create your store</Link>
      </p>

      <Link href="/" className="login-back">
        <ArrowLeftIcon />
        Back to the storefront
      </Link>
    </>
  );
}
