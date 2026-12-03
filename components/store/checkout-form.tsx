"use client";

import { useActionState } from "react";
import { placeOrderAction } from "@/app/actions/checkout";
import { FlashMessage } from "@/components/flash-message";
import { AlertIcon } from "@/components/icons";
import { SubmitButton } from "@/components/submit-button";
import type { ActionState } from "@/lib/types";

const initialState: ActionState = {};

function fieldClass(hasError: boolean): string {
  return hasError ? "input input-error" : "input";
}

export function CheckoutForm({ storeSlug }: { storeSlug?: string }) {
  const [state, formAction] = useActionState(placeOrderAction, initialState);
  const errors = state.fieldErrors ?? {};
  const values = state.values ?? {};

  return (
    <form action={formAction} className="checkout-card" noValidate>
      {storeSlug ? <input type="hidden" name="store_slug" value={storeSlug} /> : null}
      {state.error ? (
        <FlashMessage message={state.error} tone="error" />
      ) : null}

      <section className="checkout-section">
        <div className="checkout-section-head">
          <h2>Contact</h2>
          <p>We&apos;ll use these details to confirm the order and artwork.</p>
        </div>
        <div className="form-grid">
          <div className="field span-2">
            <label className="label" htmlFor="customer_name">
              Full name
            </label>
            <input
              id="customer_name"
              name="customer_name"
              className={fieldClass(Boolean(errors.customer_name))}
              defaultValue={values.customer_name ?? ""}
              autoComplete="name"
              placeholder="Your full name"
            />
            {errors.customer_name ? (
              <span className="field-error">{errors.customer_name}</span>
            ) : null}
          </div>

          <div className="field">
            <label className="label" htmlFor="email">
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              className={fieldClass(Boolean(errors.email))}
              defaultValue={values.email ?? ""}
              autoComplete="email"
              placeholder="you@example.com"
            />
            {errors.email ? (
              <span className="field-error">{errors.email}</span>
            ) : null}
          </div>

          <div className="field">
            <label className="label" htmlFor="phone">
              Phone <span className="muted">(optional)</span>
            </label>
            <input
              id="phone"
              name="phone"
              className={fieldClass(Boolean(errors.phone))}
              defaultValue={values.phone ?? ""}
              autoComplete="tel"
              placeholder="For delivery questions"
            />
            {errors.phone ? (
              <span className="field-error">{errors.phone}</span>
            ) : null}
          </div>
        </div>
      </section>

      <section className="checkout-section">
        <div className="checkout-section-head">
          <h2>Delivery address</h2>
          <p>Where should the finished work go?</p>
        </div>
        <div className="form-grid">
          <div className="field span-2">
            <label className="label" htmlFor="address">
              Street address
            </label>
            <input
              id="address"
              name="address"
              className={fieldClass(Boolean(errors.address))}
              defaultValue={values.address ?? ""}
              autoComplete="street-address"
              placeholder="House number and street"
            />
            {errors.address ? (
              <span className="field-error">{errors.address}</span>
            ) : null}
          </div>

          <div className="field">
            <label className="label" htmlFor="city">
              City
            </label>
            <input
              id="city"
              name="city"
              className={fieldClass(Boolean(errors.city))}
              defaultValue={values.city ?? ""}
              autoComplete="address-level2"
              placeholder="City"
            />
            {errors.city ? (
              <span className="field-error">{errors.city}</span>
            ) : null}
          </div>

          <div className="field">
            <label className="label" htmlFor="region">
              State / region <span className="muted">(optional)</span>
            </label>
            <input
              id="region"
              name="region"
              className={fieldClass(Boolean(errors.region))}
              defaultValue={values.region ?? ""}
              autoComplete="address-level1"
              placeholder="State or region"
            />
            {errors.region ? (
              <span className="field-error">{errors.region}</span>
            ) : null}
          </div>

          <div className="field">
            <label className="label" htmlFor="postal_code">
              Postal code
            </label>
            <input
              id="postal_code"
              name="postal_code"
              className={fieldClass(Boolean(errors.postal_code))}
              defaultValue={values.postal_code ?? ""}
              autoComplete="postal-code"
              placeholder="Postal code"
            />
            {errors.postal_code ? (
              <span className="field-error">{errors.postal_code}</span>
            ) : null}
          </div>

          <div className="field">
            <label className="label" htmlFor="country">
              Country
            </label>
            <input
              id="country"
              name="country"
              className={fieldClass(Boolean(errors.country))}
              defaultValue={values.country ?? ""}
              autoComplete="country-name"
              placeholder="Country"
            />
            {errors.country ? (
              <span className="field-error">{errors.country}</span>
            ) : null}
          </div>

          <div className="field span-2">
            <label className="label" htmlFor="notes">
              Order notes <span className="muted">(optional)</span>
            </label>
            <textarea
              id="notes"
              name="notes"
              className={`textarea ${errors.notes ? "input-error" : ""}`}
              defaultValue={values.notes ?? ""}
              placeholder="Artwork notes, finish, deadline or anything else we should know"
            />
            {errors.notes ? (
              <span className="field-error">{errors.notes}</span>
            ) : null}
          </div>
        </div>
      </section>

      <section className="checkout-section">
        <div className="checkout-section-head">
          <h2>Payment & proof</h2>
        </div>
        <div className="payment-note">
          <AlertIcon />
          <div>
            <strong>No payment is collected online.</strong> This places the
            order and the studio will follow up to confirm artwork, delivery and
            payment before production. Your details are only used for this order.
          </div>
        </div>
        <div className="form-actions">
          <SubmitButton pendingText="Placing order...">
            Place order
          </SubmitButton>
          <span className="help">
            You&apos;ll get an order number on the next screen. Artwork can
            follow by email.
          </span>
        </div>
      </section>
    </form>
  );
}
