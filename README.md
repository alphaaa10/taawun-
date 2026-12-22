# Taawun (تعاون)

A calm, mobile-first Next.js App Router PWA for Muslim communities in India (default launch area: Vasai-Virar, Maharashtra).

## Features

- **Business Directory** — Discover local Muslim-owned and community businesses with category browsing, debounced fuzzy search (`pg_trgm` + synonym expansion), JustDial-style location form (locality, address, landmark, optional 1-tap GPS, Google Business Profile link), compressed logo & photo uploads, reviews, and moderation.
- **Sadqa & Charity** — Browse verified campaigns under **Money**, **Clothes**, and **Food Supply**, submit private help requests, volunteer for tasks, and use the built-in Zakat calculator. Taawun never handles money directly; donations go directly to the organizer's UPI or cash contact.
- **Daily Worship & Masjid** — Calculated prayer times (Hanafi / Karachi defaults via `adhan`), jamaat schedules, nearby masjid directory, real-time janaza & community announcements, and Qibla compass with Google Qibla Finder fallback.
- **Roles & Admin Console** — `/admin` console for moderators, admins, and super admins to review pending listings (with photos, Google Profile link, and rejection reasons), manage claims, reports, masjids, and user roles.
- **PWA & Offline Support** — Service worker via Serwist with offline fallback (`/~offline`), CSP headers, and optional Google Maps Embed card with instant address + **Open in Google Maps** fallback.

## Tech Stack

- **Framework:** Next.js `16.5.3` (App Router), React `19.3.1`, TypeScript (strict)
- **Styling & UI:** Tailwind CSS `4.3.5`, Framer Motion, Tabler Icons
- **State & Data:** TanStack Query, Zustand, Zod, React Hook Form
- **Backend:** Supabase (Postgres, PostGIS, `pg_trgm`, Auth with Google OAuth & Email OTP, Storage, Realtime)
- **Media & Maps:** `browser-image-compression` (Web Worker WebP), optional Google Maps Embed API
- **PWA:** `@serwist/next`

## Getting Started

```bash
npm install
cp .env.example .env
npm run dev
```

Open `http://localhost:3000`.

> **Note:** On Windows, `npm run dev` compiles routes on demand (first visit to a route can take ~2–5 s). For production-like speed, run `npm run build && npm run start`.

## Environment Variables

Copy `.env.example` to `.env`:

| Variable | Required | Description |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Yes (Supabase mode) | Your Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Yes (Supabase mode) | Your Supabase anon/publishable key (never use `service_role` in client env) |
| `NEXT_PUBLIC_DATA_SOURCE` | No | `mock` or `supabase` (auto-detects Supabase when env vars are set) |
| `NEXT_PUBLIC_GOOGLE_MAPS_EMBED_KEY` | No | Optional free **Maps Embed API** key for embedded maps on listing & masjid pages |

If Supabase env vars are omitted, the app runs against the built-in mock repository layer (`localStorage`).

## Supabase Setup

Run the SQL scripts in **Supabase Dashboard → SQL Editor** in this exact order:

1. `supabase/setup.sql`
2. `supabase/migrations/001_super_admin_and_phase2_fixes.sql`
3. `supabase/migrations/002_google_maps_url.sql`
4. `supabase/migrations/003_charity_categories_and_search.sql`

Optional seed / verification scripts:
- `supabase/seed_one_per_section.sql` or `supabase/seed_demo.sql`
- `supabase/bootstrap_admins.sql`
- `supabase/tests/rls_checks.sql`

For full setup details (including Google OAuth and Storage buckets `business-photos` & `avatars`), see [`docs/SUPABASE_SETUP.md`](docs/SUPABASE_SETUP.md).

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start dev server (`next dev --webpack`) |
| `npm run build` | Production build |
| `npm run start` | Start production server |
| `npm run typecheck` | TypeScript check (`tsc --noEmit`) |
| `npm run lint` | ESLint (`--max-warnings=0`) |
| `npm test` | Run unit tests with Vitest |
| `npm run test:e2e` | Run Playwright end-to-end tests |

## Deployment Checklist

1. Run all SQL migrations listed above in Supabase SQL Editor.
2. Add your production URL under **Supabase → Authentication → URL Configuration** (and enable Google OAuth if needed).
3. Configure `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, and optional `NEXT_PUBLIC_GOOGLE_MAPS_EMBED_KEY` in your hosting provider.
4. Run `npm run typecheck`, `npm run lint`, `npm test`, and `npm run build`.
5. Keep Supabase Free Plan active with `.github/workflows/keepalive.yml`.

## Documentation

- [`docs/APP_FLOW.md`](docs/APP_FLOW.md) — Application architecture and user flows
- [`docs/SUPABASE_SETUP.md`](docs/SUPABASE_SETUP.md) — Database, Auth, and Storage setup
- [`docs/ONESIGNAL_SETUP.md`](docs/ONESIGNAL_SETUP.md) — Push notifications setup
- [`docs/QA_CHECKLIST.md`](docs/QA_CHECKLIST.md) — Pre-release QA checklist
- [`docs/DECISIONS.md`](docs/DECISIONS.md) — Design and technical decisions
- [`docs/PROGRESS.md`](docs/PROGRESS.md) — Build progress log

## License

Private project.
