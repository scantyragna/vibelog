import Link from "next/link";
import { ArrowRightIcon } from "@/components/icons";
import styles from "./platform-showcase.module.css";
import { getStoreThemeStyle } from "@/lib/theme";
import type { DemoStore } from "@/lib/platform-demo";

type StorePreviewCardProps = {
  store: DemoStore;
};

export function StorePreviewCard({ store }: StorePreviewCardProps) {
  return (
    <Link
      href={`/showcase/${store.slug}`}
      className={styles.sampleCard}
      style={getStoreThemeStyle(store.primary, store.accent, store.industry)}
      aria-label={`View the fictional ${store.name} ${store.industryLabel} store sample`}
    >
      <span className={styles.sampleCardMedia}>
        <img src={store.image} alt={store.imageAlt} loading="lazy" />
        <span className={styles.sampleIndustry}>{store.industryLabel}</span>
        <span className={styles.sampleFlag}>Fictional shop</span>
      </span>
      <span className={styles.sampleCardBody}>
        <span className={styles.sampleCardTop}>
          <span>
            <span className={styles.sampleCardName}>{store.name}</span>
            <span className={styles.sampleCardDescriptor}>{store.descriptor}</span>
          </span>
        </span>
        <span className={styles.sampleCardDescription}>{store.description}</span>
        <span
          className={styles.catalogueList}
          aria-label={`Sample catalogue for ${store.name}`}
        >
          {store.products.map((product) => (
            <span className={styles.catalogueRow} key={product.name}>
              <img
                className={styles.catalogueThumb}
                src={product.image}
                alt=""
                loading="lazy"
              />
              <span className={styles.catalogueRowName}>{product.name}</span>
              <span className={styles.catalogueRowPrice}>{product.price}</span>
            </span>
          ))}
        </span>
        <span className={styles.sampleCardLink}>
          Explore the sample shop <ArrowRightIcon />
        </span>
      </span>
    </Link>
  );
}
