import Link from "next/link";
import { addToCartAction } from "@/app/actions/cart";
import { SubmitButton } from "@/components/submit-button";
import { formatMoney } from "@/lib/money";
import type { ProductWithCategory } from "@/lib/types";

type ProductCardProps = {
  product: ProductWithCategory;
  currency: string;
  returnTo?: string;
};

export function ProductCard({
  product,
  currency,
  returnTo = "/",
}: ProductCardProps) {
  const soldOut = product.stock <= 0;
  const lowStock = !product.made_to_order && product.stock > 0 && product.stock <= 5;
  const onSale =
    product.compare_at_cents !== null &&
    product.compare_at_cents > product.price_cents;

  return (
    <article className="product-card">
      <Link
        href={`/product/${product.slug}`}
        className="product-media"
        aria-label={product.name}
      >
        <img
          src={product.image || "/images/placeholder.svg"}
          alt={product.name}
          loading="lazy"
        />
        <span className="product-badges">
          {onSale ? <span className="badge badge-sale">Sale</span> : null}
          {soldOut ? (
            <span className="badge badge-out">Sold out</span>
          ) : lowStock ? (
            <span className="badge badge-low">Only {product.stock} left</span>
          ) : product.made_to_order ? (
            <span className="badge badge-moss">Made to order</span>
          ) : null}
        </span>
      </Link>

      <div className="product-body">
        {product.category_name ? (
          <span className="product-cat">{product.category_name}</span>
        ) : null}
        <Link href={`/product/${product.slug}`}>
          <h3 className="product-title">{product.name}</h3>
        </Link>

        <div className="product-foot">
          <div>
            <div className="price-row">
              <span className="price">
                {formatMoney(product.price_cents, currency)}
              </span>
              {onSale && product.compare_at_cents ? (
                <span className="compare">
                  {formatMoney(product.compare_at_cents, currency)}
                </span>
              ) : null}
            </div>
            {product.unit_label ? (
              <span className="unit-label">{product.unit_label}</span>
            ) : null}
            {lowStock ? (
              <span className="stock-note">A few left in the studio</span>
            ) : product.made_to_order && product.turnaround ? (
              <span className="stock-note">{product.turnaround}</span>
            ) : null}
          </div>

          {!soldOut ? (
            <form action={addToCartAction} className="quick-add">
              <input type="hidden" name="product_id" value={product.id} />
              <input type="hidden" name="quantity" value="1" />
              <input type="hidden" name="redirect_to" value={returnTo} />
              <SubmitButton className="btn" pendingText="Adding...">
                Add
              </SubmitButton>
            </form>
          ) : (
            <span className="badge">Unavailable</span>
          )}
        </div>
      </div>
    </article>
  );
}
