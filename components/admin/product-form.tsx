"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { saveProductAction } from "@/app/actions/admin-products";
import { FlashMessage } from "@/components/flash-message";
import { ImageIcon } from "@/components/icons";
import { SubmitButton } from "@/components/submit-button";
import { formatMoneyInput } from "@/lib/money";
import type { ActionState, Category, Product } from "@/lib/types";

type ProductFormProps = {
  product?: Product;
  categories: Category[];
  currency: string;
};

export function ProductForm({ product, categories, currency }: ProductFormProps) {
  const [state, formAction] = useActionState(saveProductAction, {} as ActionState);
  const errors = state.fieldErrors ?? {};
  const [preview, setPreview] = useState(product?.image ?? "");
  const [imageUrl, setImageUrl] = useState(product?.image ?? "");

  function fieldClass(hasError: boolean): string {
    return hasError ? "input input-error" : "input";
  }

  return (
    <form action={formAction} className="admin-form">
      {product ? <input type="hidden" name="id" value={product.id} /> : null}

      {state.error ? (
        <FlashMessage message={state.error} tone="error" />
      ) : null}

      <div className="admin-form-grid">
        <div className="settings-main">
          <section className="form-panel">
            <div className="form-panel-head">
              <h2>Product details</h2>
              <p>The name, story and collection customers will see.</p>
            </div>
            <div className="form-panel-body">
              <div className="form-grid">
                <div className="field span-2">
                  <label className="label" htmlFor="name">
                    Product name
                  </label>
                  <input
                    id="name"
                    name="name"
                    className={fieldClass(Boolean(errors.name))}
                    defaultValue={product?.name ?? ""}
                    placeholder="e.g. Handthrown Stoneware Mug"
                  />
                  {errors.name ? (
                    <span className="field-error">{errors.name}</span>
                  ) : null}
                </div>

                <div className="field">
                  <label className="label" htmlFor="slug">
                    URL slug
                  </label>
                  <input
                    id="slug"
                    name="slug"
                    className={fieldClass(Boolean(errors.slug))}
                    defaultValue={product?.slug ?? ""}
                    placeholder="handthrown-stoneware-mug"
                  />
                  <span className="help">
                    Leave blank to generate from the name.
                  </span>
                  {errors.slug ? (
                    <span className="field-error">{errors.slug}</span>
                  ) : null}
                </div>

                <div className="field">
                  <label className="label" htmlFor="category_id">
                    Category
                  </label>
                  <select
                    id="category_id"
                    name="category_id"
                    className={fieldClass(Boolean(errors.category_id))}
                    defaultValue={product?.category_id ?? ""}
                  >
                    <option value="">No category</option>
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

                <div className="field span-2">
                  <label className="label" htmlFor="description">
                    Description
                  </label>
                  <textarea
                    id="description"
                    name="description"
                    className={`textarea ${errors.description ? "input-error" : ""}`}
                    defaultValue={product?.description ?? ""}
                    rows={6}
                    placeholder="Materials, dimensions, care and the story behind the piece..."
                  />
                  {errors.description ? (
                    <span className="field-error">{errors.description}</span>
                  ) : null}
                </div>
              </div>
            </div>
          </section>

          <section className="form-panel">
            <div className="form-panel-head">
              <h2>Pricing & inventory</h2>
              <p>Prices are stored in {currency}. Stock is adjusted when orders are placed.</p>
            </div>
            <div className="form-panel-body">
              <div className="form-grid">
                <div className="field">
                  <label className="label" htmlFor="price">
                    Price ({currency})
                  </label>
                  <input
                    id="price"
                    name="price"
                    inputMode="decimal"
                    className={fieldClass(Boolean(errors.price))}
                    defaultValue={
                      product ? formatMoneyInput(product.price_cents) : ""
                    }
                    placeholder="24.00"
                  />
                  {errors.price ? (
                    <span className="field-error">{errors.price}</span>
                  ) : null}
                </div>

                <div className="field">
                  <label className="label" htmlFor="compare_at_price">
                    Compare-at price ({currency})
                  </label>
                  <input
                    id="compare_at_price"
                    name="compare_at_price"
                    inputMode="decimal"
                    className={fieldClass(Boolean(errors.compare_at_price))}
                    defaultValue={
                      product?.compare_at_cents
                        ? formatMoneyInput(product.compare_at_cents)
                        : ""
                    }
                    placeholder="Optional"
                  />
                  <span className="help">
                    Shown crossed out. Leave blank if not on sale.
                  </span>
                  {errors.compare_at_price ? (
                    <span className="field-error">{errors.compare_at_price}</span>
                  ) : null}
                </div>

                <div className="field">
                  <label className="label" htmlFor="sku">
                    SKU
                  </label>
                  <input
                    id="sku"
                    name="sku"
                    className={fieldClass(Boolean(errors.sku))}
                    defaultValue={product?.sku ?? ""}
                    placeholder="AO-TW-01"
                  />
                  {errors.sku ? (
                    <span className="field-error">{errors.sku}</span>
                  ) : null}
                </div>

                <div className="field">
                  <label className="label" htmlFor="stock">
                    Stock on hand
                  </label>
                  <input
                    id="stock"
                    name="stock"
                    type="number"
                    min="0"
                    step="1"
                    className={fieldClass(Boolean(errors.stock))}
                    defaultValue={product?.stock ?? 0}
                  />
                  {errors.stock ? (
                    <span className="field-error">{errors.stock}</span>
                  ) : null}
                </div>
              </div>
            </div>
          </section>

          <section className="form-panel">
            <div className="form-panel-head">
              <h2>Product image</h2>
              <p>Upload a square image for the best results. JPG, PNG, WebP, GIF or AVIF up to 5 MB.</p>
            </div>
            <div className="form-panel-body">
              <div className="image-preview">
                {preview ? (
                  <img src={preview} alt="Product preview" />
                ) : (
                  <div className="image-preview-placeholder">
                    <ImageIcon />
                    <span>No image yet</span>
                  </div>
                )}
              </div>

              <div className="field">
                <label className="label" htmlFor="image_url">
                  Image URL
                </label>
                <div className="inline-form" style={{ display: "flex", width: "100%" }}>
                  <input
                    id="image_url"
                    name="image_url"
                    className={fieldClass(Boolean(errors.image))}
                    value={imageUrl}
                    onChange={(event) => {
                      setImageUrl(event.target.value);
                      setPreview(event.target.value);
                    }}
                    placeholder="/images/products/mug.svg or https://..."
                    style={{ flex: 1, minWidth: 0 }}
                  />
                  {imageUrl ? (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => {
                        setImageUrl("");
                        setPreview("");
                      }}
                    >
                      Clear
                    </button>
                  ) : null}
                </div>
                {errors.image ? (
                  <span className="field-error">{errors.image}</span>
                ) : null}
              </div>

              <div className="field">
                <label className="label" htmlFor="image_file">
                  Or upload a new image
                </label>
                <input
                  id="image_file"
                  name="image_file"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                  className="file-input"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file) {
                      setPreview(URL.createObjectURL(file));
                    }
                  }}
                />
                <span className="help">
                  An uploaded file takes priority over the URL above.
                </span>
              </div>
            </div>
          </section>
        </div>

        <aside className="admin-form-side">
          <section className="form-panel">
            <div className="form-panel-head">
              <h2>Visibility</h2>
            </div>
            <div className="form-panel-body">
              <div className="checkbox-stack">
                <div className="checkbox-row">
                  <input
                    id="published"
                    name="published"
                    type="checkbox"
                    defaultChecked={product ? Boolean(product.published) : true}
                  />
                  <label htmlFor="published">
                    Published
                    <span className="help">
                      Show this product in the storefront.
                    </span>
                  </label>
                </div>
                <div className="checkbox-row">
                  <input
                    id="featured"
                    name="featured"
                    type="checkbox"
                    defaultChecked={product ? Boolean(product.featured) : false}
                  />
                  <label htmlFor="featured">
                    Featured
                    <span className="help">
                      Prioritise this piece in the collection.
                    </span>
                  </label>
                </div>
              </div>
            </div>
          </section>

          <section className="form-panel">
            <div className="form-panel-body">
              <div className="side-actions">
                <SubmitButton className="btn btn-primary btn-block" pendingText="Saving...">
                  {product ? "Save changes" : "Create product"}
                </SubmitButton>
                <Link href="/admin/products" className="btn btn-secondary btn-block">
                  Cancel
                </Link>
                {product && product.published ? (
                  <a
                    href={`/product/${product.slug}`}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-ghost btn-block"
                  >
                    View in store
                  </a>
                ) : null}
              </div>
              {product ? (
                <p className="form-note" style={{ marginTop: 14 }}>
                  Last updated{" "}
                  {new Intl.DateTimeFormat("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  }).format(new Date(product.updated_at))}
                  .
                </p>
              ) : null}
            </div>
          </section>
        </aside>
      </div>
    </form>
  );
}
