# ModVault

A curated distribution platform for game mods, injectors and tools. Public catalogue, versioned releases, short-lived download links, and a private admin console with direct-to-R2 uploads.

## Stack

- **Frontend** — React 19, Vite, TypeScript, Tailwind CSS 4, shadcn-style Radix primitives, Lucide, TanStack Query, React Router.
- **Data** — Supabase (Postgres, Auth, Row Level Security).
- **Storage** — Cloudflare R2 through S3-compatible signed URLs.
- **API** — Vercel serverless functions (`/api`), Zod validation, service-role access kept server-side.

## Project layout

```
api/                     Vercel serverless functions
  _lib/                  env, auth, rate limiting, R2, Supabase admin client
  admin/                 protected CRUD, presign, stats
  download/[id].ts       short-lived download redirects
  media.ts               signed media redirects
src/
  components/            UI primitives, shared and admin components
  layouts/               public and admin shells
  lib/                   Supabase client, auth, queries, uploads, formatting
  pages/                 public pages and admin pages
  shared/schemas.ts      Zod contracts shared by client and API
  types/                 generated-style database types and view models
supabase/migrations/     schema, RLS, RPCs, views, category seed
```

## Local setup

```bash
npm install
cp .env.example .env
npm run dev
```

The app degrades gracefully without credentials: public data sections hide and a configuration notice appears. Admin routes remain locked.

## Environment

| Variable | Scope | Purpose |
| --- | --- | --- |
| `VITE_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_URL` | client | Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` / `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | client | Supabase anon/publishable key (RLS enforced) |
| `SUPABASE_URL` | server | Supabase project URL (falls back to the VITE_ name) |
| `SUPABASE_SECRET_KEY` / `SUPABASE_SERVICE_ROLE_KEY` | server | Admin API and privileged reads/writes |
| `R2_ACCOUNT_ID` | server | Cloudflare account ID |
| `R2_ACCESS_KEY_ID` | server | R2 token access key |
| `R2_SECRET_ACCESS_KEY` | server | R2 token secret |
| `R2_BUCKET_NAME` | server | Bucket holding files and media |
| `R2_PUBLIC_URL` | server | Optional public base URL; media is still served through `/api/media` |
| `APP_URL` | server | Canonical origin, used for absolute URLs |

Never prefix server variables with `VITE_`. Anything prefixed is shipped to the browser.

## Supabase

1. Create a project.
2. Apply the migration — either paste `supabase/migrations/20260101000000_init.sql` into the SQL editor, or run `supabase db push` with the CLI linked to the project.
3. Create the administrator in **Authentication → Users** (email + password). There is no public sign-up.
4. Promote the account:

```sql
update public.profiles
set role = 'admin'
where id = (select id from auth.users where email = 'admin@example.com');
```

The migration seeds categories only — no placeholder releases.

### Schema notes

- `downloads.status` is `draft | published | archived`; public reads are restricted to `published`.
- `download_count` increments through the `record_download()` security-definer RPC.
- `public_stats`, `category_stats` and `admin_stats()` back the counters; RLS applies to every table.
- Categories are `on delete restrict`: a category holding releases cannot be deleted.

## Cloudflare R2

1. Create a bucket.
2. Create an API token with **Object Read & Write** for that bucket.
3. Add a CORS policy so the browser can PUT directly to the presigned URLs:

```json
[
  {
    "AllowedOrigins": ["http://localhost:5173", "https://your-domain.example"],
    "AllowedMethods": ["GET", "PUT", "HEAD"],
    "AllowedHeaders": ["Content-Type"],
    "ExposeHeaders": ["ETag"],
    "MaxAgeSeconds": 3600
  }
]
```

Uploads use `files/YYYY-MM-DD/<uuid>.<ext>` and `media/YYYY-MM-DD/<uuid>.<ext>`. Keys are validated against strict patterns server-side; anything outside these prefixes or extensions is rejected.

`R2_PUBLIC_URL` is optional. Media can always be served through `/api/media?key=...`, which verifies the key shape and issues a short-lived signed redirect. Public object URLs are never exposed by the presign endpoint.

## Deploying to Vercel

1. Import the repository.
2. Add every variable from the table above in **Project → Settings → Environment Variables** (`APP_URL` = production origin).
3. Deploy. `vercel.json` builds with Vite, serves `dist`, and rewrites non-`api/` routes to the SPA.
4. Set the R2 CORS origin to the production domain and re-deploy if the URL changes.

## How downloads work

1. A visitor requests a release. The client calls `POST /api/download/:id`.
2. The API checks the release is published, rate-limits by IP, signs a 120-second R2 URL, records the download, and returns `{ url, fileName, expiresIn }`.
3. The browser follows the signed URL. No permanent object URL ever reaches the client.

Admin uploads follow the same pattern: `POST /api/admin/presign` → direct browser PUT to R2 with progress → save verifies the object with a HEAD request and adopts the real stored size.

## API surface

| Method | Route | Auth |
| --- | --- | --- |
| `POST` | `/api/download/:id` | public, rate limited |
| `GET` | `/api/media?key=` | public, rate limited |
| `POST` | `/api/admin/presign` | admin |
| `GET` | `/api/admin/stats` | admin |
| `GET`/`POST` | `/api/admin/downloads` | admin |
| `GET`/`PATCH`/`DELETE` | `/api/admin/downloads/:id` | admin |
| `POST` | `/api/admin/categories` | admin |
| `PATCH`/`DELETE` | `/api/admin/categories/:id` | admin |

Every admin call verifies the Supabase access token and the `admin` role server-side before touching the service-role client.

## Security notes

- Service-role and R2 secrets exist only in server functions.
- RLS permits anonymous reads of published releases and aggregate views only.
- Zod validates every request body and query parameter; upload keys and extensions are checked again on save.
- Download and media routes are rate-limited per IP (12/min and 600/min). The limiter lives in module memory, so on serverless it applies per warm instance — put a WAF or edge rate limit in front for strict global enforcement.
- Download links expire after 120 seconds; media links after 10 minutes.

## Scripts

```bash
npm run dev           # Vite dev server
npm run build         # typecheck + production bundle
npm run preview       # preview the build
npm run typecheck     # frontend TypeScript
npm run typecheck:api # serverless function TypeScript
```
