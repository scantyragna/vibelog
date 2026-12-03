"use client";

import { useActionState } from "react";
import { submitInquiryAction } from "@/app/actions/inquiries";
import { FlashMessage } from "@/components/flash-message";
import { SubmitButton } from "@/components/submit-button";
import type { ActionState, Category, Product } from "@/lib/types";

type InquiryProduct = Pick<Product, "id" | "name" | "category_id" | "slug">;

type InquiryFormProps = {
  categories: Category[];
  products: InquiryProduct[];
  defaultCategoryId?: string;
  defaultProductId?: string;
};

const initialState: ActionState = {};

function fieldClass(hasError: boolean): string {
  return hasError ? "input input-error" : "input";
}

export function InquiryForm({
  categories,
  products,
  defaultCategoryId = "",
  defaultProductId = "",
}: InquiryFormProps) {
  const [state, formAction] = useActionState(submitInquiryAction, initialState);
  const errors = state.fieldErrors ?? {};
  const values = state.values ?? {};
  const categoryValue = values.category_id ?? defaultCategoryId;
  const productValue = values.product_id ?? defaultProductId;

  return (
    <form action={formAction} className="inquiry-card" noValidate>
      {state.error ? <FlashMessage message={state.error} tone="error" /> : null}

      <div className="form-grid">
        <div className="field">
          <label className="label" htmlFor="name">
            Your name
          </label>
          <input
            id="name"
            name="name"
            className={fieldClass(Boolean(errors.name))}
            defaultValue={values.name ?? ""}
            autoComplete="name"
            placeholder="Full name"
          />
          {errors.name ? <span className="field-error">{errors.name}</span> : null}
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
          {errors.email ? <span className="field-error">{errors.email}</span> : null}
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
            placeholder="Phone or WhatsApp"
          />
          {errors.phone ? <span className="field-error">{errors.phone}</span> : null}
        </div>

        <div className="field">
          <label className="label" htmlFor="company">
            Company / brand <span className="muted">(optional)</span>
          </label>
          <input
            id="company"
            name="company"
            className={fieldClass(Boolean(errors.company))}
            defaultValue={values.company ?? ""}
            autoComplete="organization"
            placeholder="Your business name"
          />
          {errors.company ? <span className="field-error">{errors.company}</span> : null}
        </div>

        <div className="field">
          <label className="label" htmlFor="category_id">
            Service
          </label>
          <select
            id="category_id"
            name="category_id"
            className={fieldClass(Boolean(errors.category_id))}
            defaultValue={categoryValue}
          >
            <option value="">Not sure yet</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
          {errors.category_id ? (
            <span className="field-error">{errors.category_id}</span>
          ) : null}
        </div>

        <div className="field">
          <label className="label" htmlFor="product_id">
            Specific service <span className="muted">(optional)</span>
          </label>
          <select
            id="product_id"
            name="product_id"
            className={fieldClass(Boolean(errors.product_id))}
            defaultValue={productValue}
          >
            <option value="">No specific service</option>
            {products.map((product) => (
              <option key={product.id} value={product.id}>
                {product.name}
              </option>
            ))}
          </select>
          {errors.product_id ? (
            <span className="field-error">{errors.product_id}</span>
          ) : null}
        </div>

        <div className="field">
          <label className="label" htmlFor="quantity">
            Quantity <span className="muted">(optional)</span>
          </label>
          <input
            id="quantity"
            name="quantity"
            className={fieldClass(Boolean(errors.quantity))}
            defaultValue={values.quantity ?? ""}
            placeholder="e.g. 50 shirts, 2 banners"
          />
          {errors.quantity ? (
            <span className="field-error">{errors.quantity}</span>
          ) : null}
        </div>

        <div className="field">
          <label className="label" htmlFor="budget">
            Budget <span className="muted">(optional)</span>
          </label>
          <input
            id="budget"
            name="budget"
            className={fieldClass(Boolean(errors.budget))}
            defaultValue={values.budget ?? ""}
            placeholder="A range is fine"
          />
          {errors.budget ? (
            <span className="field-error">{errors.budget}</span>
          ) : null}
        </div>

        <div className="field">
          <label className="label" htmlFor="deadline">
            Deadline <span className="muted">(optional)</span>
          </label>
          <input
            id="deadline"
            name="deadline"
            className={fieldClass(Boolean(errors.deadline))}
            defaultValue={values.deadline ?? ""}
            placeholder="Date or 'ASAP'"
          />
          {errors.deadline ? (
            <span className="field-error">{errors.deadline}</span>
          ) : null}
        </div>

        <div className="field span-2">
          <label className="label" htmlFor="message">
            Tell us about the project
          </label>
          <textarea
            id="message"
            name="message"
            className={`textarea ${errors.message ? "input-error" : ""}`}
            defaultValue={values.message ?? ""}
            rows={6}
            placeholder="What are you making, what size or quantity, and anything we should know about the artwork, finish or deadline..."
          />
          {errors.message ? (
            <span className="field-error">{errors.message}</span>
          ) : null}
        </div>
      </div>

      <div className="hp-field" aria-hidden="true">
        <label htmlFor="website">Website</label>
        <input id="website" name="website" tabIndex={-1} autoComplete="off" />
      </div>

      <div className="form-actions">
        <SubmitButton pendingText="Sending brief...">
          Send the brief
        </SubmitButton>
        <span className="help">
          We usually reply within one business day. No payment is needed to
          quote.
        </span>
      </div>
    </form>
  );
}
