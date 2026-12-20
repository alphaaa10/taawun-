# Taawun — Build Progress

## Phase 1 (Mock Data Layer & Complete UI) — Complete

### Done
- Scaffolded Next.js 16.5.3 (App Router, strict TypeScript) + Tailwind CSS v4 + `@serwist/next` PWA with exact pinned versions.
- Design system (`src/app/globals.css`), `next/font/google` subsetted fonts (`Plus Jakarta Sans`, `Noto Sans Devanagari`, `Noto Naskh Arabic`, `Noto Nastaliq Urdu`), static `.app-bg` grid, logical CSS properties for future Urdu RTL.
- `next-intl` client-side message setup (`messages/en.json`, `messages/README.md`).
- Shared UI component library (`src/components/ui/*` and `src/components/shared/*`) including `<SplashIntro />` (exact 14-point geometric dome SVG), `<PrayerHeroCard />`, `<QiblaDial />`, `<SafeMapView />`, `<HoursEditor />`, `<ImageUploader />`, `<ReportDialog />`, `<OfflineBanner />`, `<BottomTabBar />`, `<AuthSheet />`, and dev-only `<DevControlsDrawer />`.
- Domain types & Zod schemas (`src/domain/*`), pure logic utilities (`src/lib/*`), 14 repository interfaces (`src/data/repositories/*`), rich fake Vasai-Virar mock seed (~40 businesses across all 8 categories & statuses, ~60 reviews, 6 masjids, 5 campaigns, 8 help requests, 6 volunteers with tasks, 10 announcements including live janaza notice), and TanStack Query hooks.
- Every Phase 1 route built: `/onboarding`, `/`, `/explore`, `/explore/search`, `/explore/c/[slug]`, `/business/[id]`, `/business/new`, `/business/[id]/edit`, `/charity`, `/charity/campaigns`, `/charity/campaigns/[id]`, `/charity/give/[targetId]`, `/charity/need-help`, `/charity/volunteer`, `/charity/zakat`, `/masjid`, `/masjid/qibla`, `/masjid/announcements`, `/masjid/[id]`, `/masjid/claim/[id]`, `/masjid/[id]/manage`, `/me`, `/me/businesses`, `/me/favorites`, `/me/help`, `/me/volunteer`, `/me/notifications`, `/me/settings`, `/admin`, `/auth`, `/legal/terms`, `/legal/privacy`, `/legal/guidelines`, `/~offline`.
- Unit tests (`tests/unit/core-logic.test.ts` — 13/13 passing) and Playwright smoke test suite (`tests/e2e/smoke.spec.ts`).
- Section 11 deliverables: `supabase/setup.sql`, `supabase/seed_demo.sql`, `supabase/tests/rls_checks.sql`, `docs/SUPABASE_SETUP.md`, `docs/DECISIONS.md`, `.env.example`.

### Waiting on User
- Owner to follow `docs/SUPABASE_SETUP.md` (steps 1–6) and reply **"Supabase ready"** to begin Phase 2.
