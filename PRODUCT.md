# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

African small businesses and SMEs that need a straightforward way to put their
catalogue online and manage incoming orders.

## Product Purpose

Vibelogue is one shared commerce platform where each owner creates a branded,
customer-facing storefront and manages that business from a private workspace.
Owners' stores are served by Vibelogue; the platform does not generate a
separate website or app for each business.

## Positioning

A simple online-shop platform for African SMEs that do not have the budget to
build and maintain a separate website. Each business gets its own storefront
and owner workspace inside Vibelogue.

## Operating Context

Each owner sets up one business, adds products and prices, maintains its
storefront, and manages that store's incoming order requests in a private
workspace. Customers browse the public storefront and can submit an order
request through the existing cart and checkout flow.

## Capabilities and Constraints

- The existing owner CMS supports products, categories, orders, store settings, onboarding, and ad drafts.
- Customer checkout submits a purchase request; it does not collect online payment.
- Each owner storefront is served by the shared Vibelogue application. Public links use `{store-slug}.vibelogue.shop`; `/stores/{slug}` remains the internal route and local-development fallback.
- The previous Ink & Press brand is legacy and must not appear in Vibelogue-facing marketing, sample dashboards, or product demonstrations. Existing store records and owner data are preserved unless the owner explicitly requests migration or deletion.
- Sample storefronts and the owner workspace preview are illustrative; their businesses, products, prices, orders, customers, and metrics are not live records. The workspace preview represents one owner managing one store, not a platform-wide cross-store dashboard.
- Curated stock photographs in sample experiences are illustrative atmosphere, not proof of customers, shops, or product availability.
- Existing AI-assisted onboarding and brand-copy/ad-draft workflows use the Groq API. The configured model can be overridden with `GROQ_MODEL`; the current default is Qwen.
- Groq-backed onboarding generates three distinct, supported storefront layout concepts, with brand colors, copy, and section order. Merchants choose a concept and can edit it before publishing.
- The designer extracts color palettes from the supplied logo and photos in the browser, then uses those palettes to create concepts. Original image files stay out of the Groq request and are placed directly in previews and the published design. It does not generate new images or products; merchants add their own catalog.
- The app must not present sample data, unimplemented integrations, or unverified capabilities as live.

## Brand Commitments

- Product name: Vibelogue.
- Shopify, Selar, and WooCommerce are references for familiar commerce workflows, clear storefront/catalogue presentation, and operational polish. Keep Vibelogue's own brand, copy, and interface; do not reproduce another product's exact identity or screens.
- Use a lively, colorful visual world led by vivid blue, purple, pink, coral, and warm yellow, balanced with clean white space. Pair the palette with thematic merchant imagery; avoid generic AI-generator styling.
- Motion should have one authored focal entrance, restrained list reveals, and short interaction feedback. Keep content visible without JavaScript and respect reduced-motion preferences.

## Evidence on Hand

- Working Next.js application and local SQLite data.
- Existing owner CMS and legacy store records, retained for migration safety and not surfaced as Vibelogue examples.
- Existing illustrative platform dashboard and fictional storefront samples.
- No confirmed testimonials, customer counts, business results, or live multi-store evidence; do not invent or imply these.

## Product Principles

- Help independent businesses launch a credible branded storefront.
- Keep core shop-management work straightforward for small teams.
- Preserve factual business and product information during AI-assisted setup.
- Clearly distinguish live commerce functionality from examples and roadmap intent.
