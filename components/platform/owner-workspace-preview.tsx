import Link from "next/link";
import {
  AsterMark,
  ArrowRightIcon,
  BagIcon,
  HomeIcon,
  PackageIcon,
  SettingsIcon,
} from "@/components/icons";
import {
  DEMO_OWNER_ORDERS,
  FEATURED_DEMO_STORE,
} from "@/lib/platform-demo";
import styles from "./platform-showcase.module.css";

export function OwnerWorkspacePreview() {
  const store = FEATURED_DEMO_STORE;

  return (
    <section
      className={styles.workspacePreview}
      aria-label={`Illustrative owner workspace for ${store.name}`}
    >
      <aside className={styles.workspaceSidebar}>
        <Link href="/" className={styles.workspaceBrand}>
          <AsterMark />
          <span>Vibelogue</span>
        </Link>

        <div className={styles.workspaceStore}>
          <span className={styles.workspaceAvatar}>M</span>
          <span className={styles.workspaceStoreText}>
            <strong>{store.name}</strong>
            <small>Owner workspace</small>
          </span>
        </div>

        <p className={styles.workspaceNavLabel}>Manage your shop</p>
        <nav className={styles.workspaceNav} aria-label="Sample owner navigation">
          <span className={`${styles.workspaceNavItem} ${styles.workspaceNavActive}`}>
            <HomeIcon />
            Overview
          </span>
          <span className={styles.workspaceNavItem}>
            <BagIcon />
            Orders
            <small className={styles.workspaceNavCount}>2</small>
          </span>
          <span className={styles.workspaceNavItem}>
            <PackageIcon />
            Products
          </span>
          <span className={styles.workspaceNavItem}>
            <SettingsIcon />
            Store details
          </span>
        </nav>

        <div className={styles.workspaceSidebarFoot}>
          Fictional sample store
          <small>Example data only</small>
        </div>
      </aside>

      <div className={styles.workspaceMain}>
        <div className={styles.workspaceTop}>
          <div className={styles.workspaceHeading}>
            <span className={styles.workspaceContext}>One owner · one store</span>
            <h2>Good morning, Morrow</h2>
            <p>Here’s what’s happening with your shop.</p>
          </div>
          <Link
            href={`/showcase/${store.slug}`}
            className={styles.workspaceLink}
          >
            View storefront
            <ArrowRightIcon />
          </Link>
        </div>

        <div className={styles.workspaceActivity}>
          <span className={styles.activityBadge}>2 sample order requests</span>
          <span className={styles.activityBadge}>3 sample products</span>
          <span className={styles.activityBadge}>Your own store workspace</span>
        </div>

        <div className={styles.workspaceColumns}>
          <section className={styles.workspacePanel}>
            <div className={styles.workspacePanelHead}>
              <div>
                <h3>Recent orders</h3>
                <p>New customer requests for this store.</p>
              </div>
              <span className={styles.samplePill}>Sample</span>
            </div>
            <div className={styles.workspaceOrderList}>
              {DEMO_OWNER_ORDERS.map((order) => (
                <div className={styles.workspaceOrderRow} key={order.number}>
                  <span className={styles.workspaceOrderIcon}>
                    <BagIcon />
                  </span>
                  <span className={styles.workspaceOrderMeta}>
                    <strong>{order.number} · {order.customer}</strong>
                    <small>{order.item}</small>
                  </span>
                  <span className={styles.workspaceOrderTotal}>{order.total}</span>
                  <span className={styles.workspaceStatus}>{order.status}</span>
                </div>
              ))}
            </div>
            <p className={styles.workspaceDisclosure}>
              Sample order requests · no payment collected in this preview
            </p>
          </section>

          <section className={styles.workspacePanel}>
            <div className={styles.workspacePanelHead}>
              <div>
                <h3>Your catalogue</h3>
                <p>Products and prices for {store.name}.</p>
              </div>
            </div>
            <div className={styles.workspaceProductsList}>
              {store.products.map((product) => (
                <div className={styles.workspaceProductRow} key={product.name}>
                  <img
                    className={styles.workspaceProductThumb}
                    src={product.image}
                    alt={product.imageAlt}
                    loading="lazy"
                  />
                  <span className={styles.workspaceProductMeta}>
                    <strong>{product.name}</strong>
                    <small>{product.detail}</small>
                  </span>
                  <span className={styles.workspaceProductPrice}>{product.price}</span>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </section>
  );
}
