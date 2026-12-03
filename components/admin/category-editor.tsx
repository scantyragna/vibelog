"use client";

import { useActionState } from "react";
import {
  deleteCategoryAction,
  saveCategoryAction,
} from "@/app/actions/admin-categories";
import { ConfirmButton } from "@/components/confirm-button";
import { FlashMessage } from "@/components/flash-message";
import { SubmitButton } from "@/components/submit-button";
import type { ActionState, CategoryWithCount } from "@/lib/types";

type CategoryEditorProps = {
  category?: CategoryWithCount;
};

export function CategoryEditor({ category }: CategoryEditorProps) {
  const [state, formAction] = useActionState(saveCategoryAction, {} as ActionState);
  const errors = state.fieldErrors ?? {};

  return (
    <div className={`panel ${category ? "category-card" : "category-add"}`}>
      <div className="panel-head">
        <div>
          <h2>{category ? category.name : "Add a category"}</h2>
          <span className="category-meta">
            {category
              ? `${Number(category.product_count)} ${
                  Number(category.product_count) === 1 ? "product" : "products"
                }`
              : "Group pieces so customers can browse by collection."}
          </span>
        </div>
      </div>

      <form action={formAction} className="panel-body form-stack">
        {category ? <input type="hidden" name="id" value={category.id} /> : null}

        {state.error ? <FlashMessage message={state.error} tone="error" /> : null}

        <div className="form-grid">
          <div className="field">
            <label className="label" htmlFor={`name-${category?.id ?? "new"}`}>
              Name
            </label>
            <input
              id={`name-${category?.id ?? "new"}`}
              name="name"
              className={errors.name ? "input input-error" : "input"}
              defaultValue={category?.name ?? ""}
              placeholder="e.g. Tableware"
            />
            {errors.name ? <span className="field-error">{errors.name}</span> : null}
          </div>

          <div className="field">
            <label className="label" htmlFor={`slug-${category?.id ?? "new"}`}>
              URL slug
            </label>
            <input
              id={`slug-${category?.id ?? "new"}`}
              name="slug"
              className={errors.slug ? "input input-error" : "input"}
              defaultValue={category?.slug ?? ""}
              placeholder="tableware"
            />
            {errors.slug ? <span className="field-error">{errors.slug}</span> : null}
          </div>

          <div className="field span-2">
            <label
              className="label"
              htmlFor={`description-${category?.id ?? "new"}`}
            >
              Description
            </label>
            <input
              id={`description-${category?.id ?? "new"}`}
              name="description"
              className={errors.description ? "input input-error" : "input"}
              defaultValue={category?.description ?? ""}
              placeholder="A short line shown above the collection."
            />
            {errors.description ? (
              <span className="field-error">{errors.description}</span>
            ) : null}
          </div>

          <div className="field">
            <label
              className="label"
              htmlFor={`sort-order-${category?.id ?? "new"}`}
            >
              Sort order
            </label>
            <input
              id={`sort-order-${category?.id ?? "new"}`}
              name="sort_order"
              type="number"
              min="0"
              step="1"
              className={errors.sort_order ? "input input-error" : "input"}
              defaultValue={category?.sort_order ?? 0}
            />
            <span className="help">Lower numbers appear first.</span>
            {errors.sort_order ? (
              <span className="field-error">{errors.sort_order}</span>
            ) : null}
          </div>
        </div>

        <div className="form-actions">
          <SubmitButton pendingText="Saving...">
            {category ? "Save category" : "Add category"}
          </SubmitButton>
        </div>
      </form>

      {category ? (
        <div className="category-delete-row">
          <form action={deleteCategoryAction}>
            <input type="hidden" name="id" value={category.id} />
            <ConfirmButton
              message={`Delete the "${category.name}" category? Products must be moved to another category first.`}
            >
              Delete category
            </ConfirmButton>
          </form>
        </div>
      ) : null}
    </div>
  );
}
