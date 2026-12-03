"use client";

import { useActionState } from "react";
import { signupAction } from "@/app/actions/auth";
import { FlashMessage } from "@/components/flash-message";
import { SubmitButton } from "@/components/submit-button";
import { LockIcon } from "@/components/icons";
import type { ActionState } from "@/lib/types";

export function SignupForm() {
  const [state, formAction] = useActionState(signupAction, {} as ActionState);
  const values = state.values ?? {};

  return (
    <>
      <p className="eyebrow" style={{ marginBottom: 8 }}>Create a workspace</p>
      <h1>Let’s get your shop started.</h1>
      <p>Create your account, then shape a storefront draft around your business.</p>

      <form action={formAction} className="login-form">
        {state.error ? <FlashMessage message={state.error} tone="error" /> : null}
        <div className="field">
          <label className="label" htmlFor="signup-name">Business name</label>
          <input id="signup-name" name="name" className="input" required maxLength={80} defaultValue={values.name || ""} placeholder="Your shop or studio" autoComplete="organization" />
        </div>
        <div className="field">
          <label className="label" htmlFor="signup-phone">Phone number</label>
          <input id="signup-phone" name="phone" className="input" required maxLength={40} defaultValue={values.phone || ""} placeholder="+233..." autoComplete="tel" />
        </div>
        <div className="field">
          <label className="label" htmlFor="signup-email">Email</label>
          <input id="signup-email" name="email" type="email" className="input" required defaultValue={values.email || ""} placeholder="you@example.com" autoComplete="email" />
        </div>
        <div className="field">
          <label className="label" htmlFor="signup-password">Password</label>
          <input id="signup-password" name="password" type="password" className="input" required minLength={12} placeholder="At least 12 characters" autoComplete="new-password" />
        </div>
        <SubmitButton className="btn btn-primary btn-block" pendingText="Creating your store...">
          <LockIcon />
          Create account
        </SubmitButton>
      </form>
    </>
  );
}
