# Taawun — Architecture & Product Decisions

This document records engineering and product decisions made during Phase 1 (and updated in Phase 2).

## D-001: Client-side `next-intl` without URL locale prefixes
- **Decision:** Use `next-intl`'s `NextIntlClientProvider` and `useTranslations()` with `messages/en.json` loaded directly on the client, without URL prefixes (`/en/...`) or Next.js middleware.
- **Why:** Keeps routes clean (`/`, `/explore`, `/charity`, `/masjid`, `/me`) and remains 100% compatible with Capacitor / Next.js static export (`output: 'export'`), which does not support middleware. Structure is ready for `hi`, `ur`, and `mr` JSON message files and `dir="rtl"` for Urdu using CSS logical properties everywhere (`ms-`, `me-`, `ps-`, `pe-`, `start`, `end`).

## D-002: Next.js 16 + Serwist PWA configuration
- **Decision:** Use exact pinned versions of Next.js, React, Tailwind CSS v4, and `@serwist/next` (webpack build mode for service worker generation) so installability, precaching, and offline fallback work reliably.
- **Why:** Verified current npm registry versions and Serwist documentation. Using `--webpack` in `next build` avoids Turbopack incompatibility with `@serwist/next`'s webpack plugin while keeping the app fast and standards-compliant.

## D-003: Fonts via `next/font/google`
- **Decision:** Load `Plus Jakarta Sans` (Latin, weights 400/500/600), `Noto Sans Devanagari` (Hindi/Marathi), `Noto Naskh Arabic` (Arabic text), and `Noto Nastaliq Urdu` (Urdu) via `next/font/google` with `display: 'swap'` and CSS variables mapped in Tailwind v4 `@theme`.
- **Why:** Matches the spec cleanly with automatic subsetting and zero layout shift.

## D-004: City & Launch Configuration (`src/config/app.ts`)
- **Decision:** Centralize app name (`Taawun`), default city (`Vasai-Virar, Maharashtra`), localities (`Vasai West`, `Vasai East`, `Nalasopara West`, `Nalasopara East`, `Virar West`, `Virar East`), coordinates, timezone (`Asia/Kolkata`), business listing limit (`5` per user), janaza radii (`5`, `10`, `25` km), zakat placeholder metal prices (clearly labelled), and ranking weights in `src/config/app.ts`.
- **Why:** Enables launching in Vasai-Virar now and scaling to additional Indian cities without code rewrites.

## D-005: Draft Legal Disclaimer & Legal Pages (Needs Lawyer Review)
- **Decision:** The Give flow disclaimer ("Taawun only shares payment details. We never receive, hold, or move money. Please verify details directly with the masjid before donating.") and the `/legal/terms`, `/legal/privacy`, and `/legal/guidelines` pages are drafted in plain English and visibly marked as **Draft — needs review by a qualified lawyer before public launch**.
- **Why:** Section 8 & 14 require plain-language legal drafts clearly flagged for legal review.

## D-006: Mock Data Layer & Versioned Persistence
- **Decision:** In Phase 1, all data flows through typed repository interfaces (`src/data/repositories/*`) wrapped by TanStack Query hooks (`src/hooks/queries/*`). The mock backend lives in `src/data/mock/` with an in-memory store persisted to `localStorage` under `taawun_mock_v1`, simulated latency (300–800 ms, configurable via dev controls), error injection via `?fail=1`, and offline simulation toggle.
- **Why:** Guarantees zero component imports a data source directly and makes Phase 2 Supabase wiring a clean swap in `src/data/index.ts`.

## D-007: Dev-only Demo Controls
- **Decision:** Gate the Demo Controls drawer strictly behind `process.env.NODE_ENV !== 'production'` (plus `?dev=1` or triple-tapping the version number in `/me`). In production builds the code path renders `null` and dev controls are unreachable.
- **Why:** Allows full QA of every role (Guest, User, Business Owner, Volunteer, Masjid Admin, Moderator), simulated offline mode, slow network, auto-approve toggle, and location switching without leaking dev tools into production.

## D-008: Demo Identity & Privacy Safety
- **Decision:** Every seeded person, business, masjid, phone number (`+91 90000 00001` range), email (`@example.invalid`), and UPI ID (`demo-*@example.upi`) is obviously fictional and tagged `is_demo: true`. Zero real names, real businesses, or photos of people are used. Charity proof images use clean respectful SVG illustrations of parcel/ration boxes only.
- **Why:** Enforces the prompt's non-negotiable privacy, respect, and fake-data rules.

## D-009: Maps & Offline Resilience
- **Decision:** Lazy-load Leaflet (`react-leaflet`) with OpenStreetMap tiles and required attribution (`© OpenStreetMap contributors`) using dynamic imports (`ssr: false`). When offline or if tiles fail to load, show a calm fallback location card with address, coordinates, and Directions button.
- **Why:** Keeps route JS bundles small, respects OSM tile usage policy, and avoids broken/blank screens offline.

## D-010: Qibla Compass Sensor Strategy
- **Decision:** Compute great-circle bearing to Kaaba (`21.4225, 39.8262`) purely mathematically on device. Request `DeviceOrientationEvent.requestPermission()` on user tap for iOS, read `webkitCompassHeading` when present or `360 - alpha` otherwise, and automatically fall back to a static compass dial showing "Face {bearing}° from north" with figure-8 calibration hint on unsupported devices.
- **Why:** Works reliably on Android Chrome, iOS Safari, and desktop browsers.

## D-011: Static-friendly Dynamic Routes
- **Decision:** All dynamic detail routes (`/business/[id]`, `/explore/c/[slug]`, `/charity/campaigns/[id]`, `/charity/give/[targetId]`, `/masjid/[id]`, `/masjid/claim/[id]`, `/masjid/[id]/manage`, `/business/[id]/edit`) are thin App Router client shells reading `useParams()` so they function smoothly in both SSR/dev and future Capacitor static builds.

## D-012: Notifications Honesty in Phase 1
- **Decision:** `/me/notifications` builds the complete UI for per-prayer reminders, janaza alerts/radius, masjid announcements, and campaign updates, plus a local browser `Notification` API demo button where supported. It clearly explains that background reminders when the app is closed require the installed Capacitor app.

## D-013: Play full splash intro on every new tab session
- **Decision:** Play the full 5.2 s connecting-dots dome intro on every new tab (`sessionStorage` scoped) rather than switching to the 1.2 s static fade after the first visit, while keeping tap-to-skip and `prefers-reduced-motion` static fallback (600 ms).
- **Why:** Explicitly requested by the owner so every cold launch showcases the Taawun dome animation.

## D-014: Super Admin & Safe Account Bootstrap
- **Decision:** Added `super_admin` via incremental migration `001_super_admin_and_phase2_fixes.sql` with `admin_set_role()` RPC and `prevent_role_escalation()` trigger. Never hardcoded emails/passwords or used a service-role key in the app; admins are promoted using `supabase/bootstrap_admins.sql` after creating accounts in Supabase Auth.
- **Why:** Complies with strict no-secrets and least-privilege rules while supporting separate `admin` and `super_admin` accounts.

## D-015: Auto-detect Supabase in Repository Factory
- **Decision:** `src/data/index.ts` selects `supabase` when `NEXT_PUBLIC_DATA_SOURCE=supabase` OR when Supabase public env variables are present (unless `NEXT_PUBLIC_DATA_SOURCE=mock` is explicitly set for tests/CI).
- **Why:** Satisfies Phase 2 requirement to default to Supabase when configured while keeping CI/unit tests fast on `mock`.

## D-016: Optional Auth Hard-Delete Edge Function Template
- **Decision:** In-app Delete my account runs the security-definer `delete_my_account()` RPC (removes private help requests, soft-deletes listings, deletes profile, signs out). Hard-deleting the `auth.users` row requires the optional `supabase/functions/delete-account/index.ts` Edge Function with `SUPABASE_SERVICE_ROLE_KEY` stored only as a Supabase secret.
- **Why:** Keeps service-role privileges completely out of the client app and repo.
