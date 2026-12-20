# Taawun — Build Progress

## Phase 1 (Mock Data Layer & Complete UI) — Complete
- All routes, design system, 14-point geometric dome intro (plays on every new tab session), mock repositories, unit tests, `supabase/setup.sql`, and `docs/SUPABASE_SETUP.md`.

## Phase 2 (Supabase Integration, Security & Docs) — Complete

### Done
- Installed pinned `@supabase/supabase-js@2.120.1` and `@supabase/ssr@0.12.7`.
- Added incremental migration `supabase/migrations/001_super_admin_and_phase2_fixes.sql` (`super_admin` role, `is_super_admin()`, `admin_set_role()`, `health_check()`, upgraded `search_businesses` & `nearby_masjids` RPCs).
- Added `supabase/bootstrap_admins.sql` (1 `admin` + 1 `super_admin`), `supabase/seed_one_per_section.sql` (1 obviously fake `is_demo` example per section), upgraded `supabase/tests/rls_checks.sql`, and optional Edge Function template `supabase/functions/delete-account/index.ts`.
- Implemented all 14 Supabase repository adapters (`src/data/supabase/repositories.ts`) with retry/backoff, friendly error translation, PostGIS RPC search/nearby masjids, Storage upload + signed URLs for private buckets.
- Wired `src/data/index.ts` factory to default to `supabase` when env keys are present (`mock` still explicit for tests & offline dev).
- Wired Google OAuth + Email OTP/magic link + first sign-in display-name prompt + action resume in `AuthSheet.tsx` and `/auth`.
- Added dev-only `/dev/health` diagnostics page.
- Added Realtime announcements & live janaza alerts hook (`src/hooks/use-realtime-announcements.ts`) with 60 s polling fallback.
- Added optional OneSignal stub (`src/lib/push.ts`) behind `NEXT_PUBLIC_ENABLE_PUSH` + `docs/ONESIGNAL_SETUP.md`.
- Upgraded `/admin` with **Super admin** Roles tab (`admin_set_role` RPC).
- Added security headers + CSP in `next.config.ts`, `.github/workflows/keepalive.yml` (twice-weekly `ping()`), and `.github/workflows/ci.yml`.
- Wrote `docs/APP_FLOW.md` (with Mermaid diagrams) and `docs/QA_CHECKLIST.md`.

### Next (User Actions)
1. Run `supabase/migrations/001_super_admin_and_phase2_fixes.sql` in Supabase SQL Editor.
2. Sign in once with your two accounts (or add them in Supabase Auth → Users), then run `supabase/bootstrap_admins.sql` with your real emails to create 1 `admin` and 1 `super_admin`.
3. Run `supabase/seed_one_per_section.sql` to populate one demo item in each section.
4. Set `NEXT_PUBLIC_DATA_SOURCE=supabase` in `.env` (or `.env.local`).
5. Visit `http://localhost:3000/dev/health` in dev mode to confirm every check is green.
