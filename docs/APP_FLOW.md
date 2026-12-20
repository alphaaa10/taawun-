# Taawun — App Flow & Architecture (`APP_FLOW.md`)

> Plain-language guide to how **Taawun** (تعاون, “mutual cooperation”) works end to end across both mock mode and Supabase.

## 1. Overview
Taawun is a calm, mobile-first community PWA for Muslims in India (launched around Vasai-Virar, Maharashtra, configurable for any city).

- **Five bottom tabs:** **Home** (`/`), **Explore** (`/explore`), **Charity** (`/charity`), **Masjid** (`/masjid`), **Me** (`/me`). The tab bar hides inside full-screen flows (onboarding, forms, steppers, Qibla, sign-in).
- **Three core features at launch:**
  1. **Business directory** — find trustworthy local shops/services fast, call or WhatsApp in one tap, list yours in under 3 minutes.
  2. **Sadqa & Charity** — verified masjid campaigns, direct giving details (Taawun never handles money), private help requests, volunteer network, and on-device Zakat calculator.
  3. **Daily Worship & Masjid** — offline prayer times (`adhan`), countdown hero, Qibla compass, Hijri date, nearby masjids with jamaat timings, announcements, and sober janaza notices.
- **Roles:** Guest, User, Business owner, Volunteer, Masjid admin, Moderator, Admin, and Super admin.

## 2. Architecture

```mermaid
flowchart TD
    UI["Mobile-First PWA UI (Next.js App Router + Tailwind + Serwist)"]
    Hooks["React Query Hooks (caching, optimistic updates)"]
    Factory["Repository Factory (src/data/index.ts)"]
    Mock["Mock Repositories (localStorage: taawun_mock_v1)"]
    SupaRepos["Supabase Repositories (retry + friendly errors)"]
    Auth["Supabase Auth (Google + Email OTP / Magic Link)"]
    DB["Postgres + PostGIS + pg_trgm + unaccent (RLS on all 22 tables)"]
    Storage["Supabase Storage (5 buckets: 3 public, 2 private)"]
    RT["Supabase Realtime (announcements + janaza + 60s poll fallback)"]

    UI --> Hooks
    Hooks --> Factory
    Factory -->|mock mode| Mock
    Factory -->|supabase mode| SupaRepos
    SupaRepos --> Auth
    SupaRepos --> DB
    SupaRepos --> Storage
    UI -.->|live janaza alerts| RT
    RT --> DB
```

**Offline & on-device:** Prayer times (`adhan`), Hijri date (`Intl`), Qibla bearing (great-circle math), and the Zakat calculator run 100% on the device with zero network calls.

## 3. First-Run Flow

```mermaid
flowchart LR
    Launch["Open / (new tab)"] --> Splash["SplashIntro (5.2s connecting-dots dome, tap to skip)"]
    Splash --> Check{"Onboarding completed?"}
    Check -->|No| Onb["/onboarding (3 steps: Area, Prayer method, Alerts)"]
    Onb --> Home["/ Home"]
    Check -->|Yes| Home
```

## 4. Section-by-Section Walkthrough

| Section / Route | Purpose & Who Sees It | Data Read / Written (Tables) | States & Key Rules |
|---|---|---|---|
| **Home** (`/`) | Public greeting, prayer hero, live janaza strip, quick tiles, nearby businesses, charity highlight, latest notices | `businesses`, `categories`, `masjids`, `campaigns`, `announcements`, `follows` | Skeleton cards; offline banner; Realtime + 60 s poll for janaza |
| **Explore & Search** (`/explore`, `/explore/search`, `/explore/c/[slug]`) | Public directory discovery, synonyms (`nalsaaz` → plumber), List/Map toggle, distance & tag filters | `categories`, RPC `search_businesses`, `businesses` | List default; OSM attribution on map; offline fallback card |
| **Business Detail** (`/business/[id]`) | Public profile with sticky Call/WhatsApp/Directions bar, hours, map, reviews, save, share, report | `businesses`, `reviews`, `favorites`, `reports` | Self-review blocked; 3 distinct reports auto-hide; Halal shows self-declared unless verified |
| **Add / Edit Business** (`/business/new`, `/business/[id]/edit`) | Signed-in user 6-step stepper with autosaved draft & client-side image compression (~200 KB WebP) | `businesses`, `business_categories`, bucket `business-photos` | Owners can only save `draft`/`pending`; limit 5 per user |
| **Charity Hub** (`/charity`, `/charity/campaigns`, `/charity/campaigns/[id]`) | Public trust-first hub; blush/cream tones; updates show delivered items only (no photos of people) | `campaigns`, `campaign_updates`, `follows` | Progress counts organizer-confirmed pledges only |
| **Give Flow** (`/charity/give/[targetId]`) | Public view of masjid UPI (`upi://pay`), QR, bank details, cash contact; signed-in optional reported pledge | `masjids`, `campaigns`, `pledges` | Never processes money; disclaimer shown prominently |
| **I Need Help** (`/charity/need-help`, `/me/help`) | Private 6-step request with explicit consent; visible only to requester & chosen masjid admins | `help_requests`, `help_request_notes` | Never public; withdraw & delete anytime |
| **Volunteer** (`/charity/volunteer`, `/me/volunteer`) | Signup with skills/areas/availability; masjid verifies; minimum fields via `volunteer_task_view` | `volunteers`, `tasks`, view `volunteer_task_view` | Pause availability toggle; photo proof in private `task-proofs` bucket |
| **Zakat Calculator** (`/charity/zakat`) | Private on-device calculation with silver (612.36 g) or gold (87.48 g) nisab | None (device only) | Editable placeholder rates; scholar consultation note |
| **Masjid & Prayer** (`/masjid`, `/masjid/[id]`, `/masjid/qibla`, `/masjid/announcements`) | Offline prayer timeline, live countdown, Ramadan mode, Qibla compass, nearby masjids, jamaat freshness warning, janaza feed | RPC `nearby_masjids`, `masjids`, `jamaat_times`, `announcements` | Stale warning after 30 days; janaza amber strip expires 3 h post-event |
| **Claim & Manage Masjid** (`/masjid/claim/[id]`, `/masjid/[id]/manage`) | Committee claims reviewed by moderators; masjid admins edit jamaat, post notices, confirm pledges, update help statuses | `masjid_claims`, `masjid_admins`, `jamaat_times`, `announcements`, `campaigns`, `pledges`, `help_requests` | Proof stored in private `verification-docs` bucket |
| **Me & Settings** (`/me`, `/me/*`) | Profile, saved businesses, my listings, my help requests, volunteer tasks, notifications (honest web vs Capacitor note), prayer/Hijri settings, Delete my account | `profiles`, `favorites`, `businesses`, `help_requests`, RPC `delete_my_account` | Demo controls stripped in production |
| **Auth** (`/auth`, AuthSheet) | Google OAuth + Email OTP/magic link; first sign-in asks display name only; resumes interrupted action | `auth.users`, `profiles` | Guests browse freely |
| **Admin / Super Admin** (`/admin`) | Moderators approve listings/claims & resolve reports; **Super admin** also assigns roles via `admin_set_role` | `businesses`, `masjid_claims`, `reports`, `profiles` | Protected by `is_moderator()` & `is_super_admin()` RLS |
| **Legal** (`/legal/terms`, `/legal/privacy`, `/legal/guidelines`) | Plain-language drafts including donation disclaimer | None | Marked for lawyer review before launch |

## 5. Lifecycle State Diagrams

### Business Listing Status
```mermaid
stateDiagram-v2
    [*] --> draft
    [*] --> pending
    draft --> pending: Submit for review
    pending --> live: Moderator approves
    pending --> rejected: Moderator rejects (with reason)
    rejected --> pending: Owner edits & resubmits
    live --> suspended: 3 reports or Moderator action
    suspended --> live: Moderator restores
```

### Help Request Status (Strictly Private)
```mermaid
stateDiagram-v2
    [*] --> submitted
    submitted --> under_verification: Masjid picks up
    under_verification --> verified: Committee verifies
    verified --> being_helped: Support begins
    being_helped --> fulfilled: Need met
    fulfilled --> closed
    submitted --> [*]: Requester withdraws & deletes
```

### Pledge Status
```mermaid
stateDiagram-v2
    [*] --> reported: Donor reports payment
    reported --> confirmed: Masjid admin confirms (updates campaign total)
    reported --> not_received: Masjid could not find payment
```

### Campaign Status
```mermaid
stateDiagram-v2
    [*] --> draft
    draft --> live: Masjid publishes
    live --> completed: Goal met / deadline passed
    live --> closed: Organizer closes
```

### Volunteer Task Status
```mermaid
stateDiagram-v2
    [*] --> assigned: Masjid assigns task
    assigned --> accepted: Volunteer accepts
    accepted --> done: Delivered (+ optional item photo)
```

## 6. Permission Matrix (Matches RLS)
| Table / Action | Guest | User | Masjid Admin | Moderator / Admin | Super Admin |
|---|---|---|---|---|---|
| Public live businesses, masjids, campaigns, notices | Read | Read | Read | Read | Read |
| Own businesses (`draft`/`pending` only) | — | Insert/Edit | Insert/Edit | Approve/Reject/Suspend | Full |
| Reviews (no self-review; 20/day cap) | Read | Insert own | Read/Reply own | Hide/Moderate | Full |
| `help_requests` | **Blocked** | Own only | Assigned masjid only | Read/Delete | Full |
| `pledges` | — | Insert `reported`, read own | Read/Confirm own masjid | Read | Full |
| `volunteer_task_view` | — | Assigned volunteer only | Masjid tasks | Read | Full |
| `profiles.role` | — | **Blocked by trigger** | **Blocked** | **Blocked** | Can assign via `admin_set_role` |

## 7. Offline, Caching & Notifications
- **Serwist PWA** caches the app shell and serves `/~offline` when offline.
- **TanStack Query** holds cached results in memory with a quiet offline banner whenever offline.
- **Prayer times, Qibla, Hijri, and Zakat** always work offline.
- **Notifications:** Web supports local browser reminders and optional OneSignal (`NEXT_PUBLIC_ENABLE_PUSH=true`). Background closed-app scheduling requires the installed Capacitor build (documented honestly in `/me/notifications`).

## 8. Next Steps After Launch
- Complete Hindi, Urdu (`dir="rtl"`), and Marathi translations in `messages/`.
- Package iOS/Android builds with Capacitor + native local prayer notifications.
- Legal review of `/legal/*` and the Give disclaimer before public release.
- Add privacy-first analytics and optional OneSignal web push when ready.
