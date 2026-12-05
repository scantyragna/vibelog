# Vercel and Supabase deployment

The application runtime uses Supabase Postgres and Supabase Storage. It no longer uses SQLite or the deployment instance's local disk. `DATABASE_URL` must be a server-side Supabase Postgres connection string (use the Supabase transaction pooler for Vercel). The public Supabase root certificate is included as `supabase-ca.crt` so PostgreSQL TLS verifies the server; replace it if the Supabase project provides a different root certificate. Keep the service-role key and database URL out of browser-exposed environment variables.

## Database setup

1. Create a Supabase project and configure `DATABASE_URL`, `SUPABASE_URL`, and `SUPABASE_SERVICE_ROLE_KEY` in Vercel's production environment variables.
2. Apply the SQL files in `supabase/migrations/` in filename order using the Supabase SQL editor or the Supabase CLI. This creates the app schema, public store-media bucket, and private voicemail bucket.
3. Configure `AUTH_RATE_LIMIT_SECRET` and `OAUTH_TOKEN_ENCRYPTION_KEY` as long random secrets. Set `GROQ_API_KEY` in Vercel for AI storefront design palettes and marketing copy generation; keep it server-side and never expose it with a `NEXT_PUBLIC_` prefix. Storefront business copy is composed from owner-provided details rather than model-generated factual claims. If importing connected social accounts, keep the same OAuth encryption key that was used by the source deployment.
4. Deploy the application. The first owner can create an account through `/admin/signup`; no demo credentials are seeded.

The SQLite database is only an optional source for a one-time migration. It is not a development or production fallback. To import it, use a protected local environment with Node 22.5+, set `DATABASE_URL`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and `SQLITE_IMPORT_PATH`, then review the target project and run:

```powershell
npm run db:import:sqlite -- --confirm-import
```

The importer preserves account and commerce IDs, copies referenced files from `SQLITE_UPLOADS_DIR` (default `public/uploads`) to the `store-media` bucket, and refuses a target containing application records. It allows only the default settings row created by the migration. It does not import sessions or rate-limit counters. Take a source backup first and do not commit the SQLite database, upload files, or credentials.

## Storage and domain

Store images and ad media are served through `/uploads/{filename}` backed by Supabase Storage; voicemail remains in its private bucket. During onboarding, owners can search Wikimedia Commons for business-keyword-matched images under reusable Creative Commons/public-domain licenses. Stock-image creator, source, and license are retained and displayed on the storefront. Without a custom storefront domain, shops are available at `/stores/{slug}` on the production URL. Vercel's production domain is used automatically, or set `PUBLIC_BASE_URL` to the production HTTPS origin for other hosts. To enable subdomain storefronts, point a registered parent domain and wildcard (`*.your-domain.example`) to Vercel, add both hostnames to the Vercel project, then set `STOREFRONT_ROOT_DOMAIN` to that parent domain.

Checkout records purchase requests only; it does not collect payment. Email verification and password recovery are not implemented. Before broad self-service signup, add verified email and account recovery, plus the required privacy, terms, support, and data-retention policies.

After deployment, verify signup, onboarding, product creation, a purchase request, uploaded image delivery, voicemail access, and account separation using two test owners. Keep social OAuth disabled until each provider's production callback URLs and app review requirements are configured.
