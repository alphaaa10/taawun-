# Taawun — Manual QA Checklist (`QA_CHECKLIST.md`)

Use this checklist before each release to verify every feature and role end to end.

## 1. Guest (Signed Out)
- [ ] New tab to `/` plays the full 5.2 s connecting-dots dome intro with no Home flash.
- [ ] Tapping anywhere skips the intro cleanly.
- [ ] Home loads greeting, Hijri + Gregorian date, prayer hero countdown, urgent strip (if live janaza exists), quick tiles, businesses, charity card, announcements.
- [ ] Explore search matches English and synonym terms (e.g., `nalsaaz` → plumber).
- [ ] Business detail shows Call, WhatsApp, Directions, Verified tooltip, hours, map (with OSM attribution), and Report button.
- [ ] Prayer times work offline (DevTools → Offline); Qibla shows static bearing fallback when no compass sensor exists.
- [ ] Zakat calculator updates live with Silver/Gold toggle and editable prices.
- [ ] Charity Give flow displays disclaimer, UPI link, QR code, copyable bank fields, and cash contact.
- [ ] Tapping a protected action (Favorite / Write review / Add business / Report pledge) opens the Sign-In sheet and resumes after sign-in.

## 2. Signed-In User
- [ ] Google sign-in redirects back cleanly; Email OTP sends and verifies code.
- [ ] First sign-in prompts **only** for a display name.
- [ ] Add business 6-step stepper autosaves draft, compresses photos, warns on duplicate within 100 m, and submits as `pending`.
- [ ] Cannot review own business; can post 1 review on another listing.
- [ ] Private help request submits with explicit consent and appears only in `/me/help`.
- [ ] Withdrawing a help request removes it immediately.
- [ ] Volunteer signup saves as `pending` until verified by a masjid admin.
- [ ] Settings → Delete my account works after confirmation dialog.

## 3. Masjid Admin
- [ ] Can update jamaat times with an effective-from date in `/masjid/[id]/manage`.
- [ ] Can post general, event, urgent, and janaza announcements (janaza appears on Home amber strip).
- [ ] Can create a campaign and confirm/reject reported donations (confirmed total updates campaign progress).
- [ ] Can view and update status of help requests assigned to their masjid only.

## 4. Moderator / Admin & Super Admin
- [ ] Moderator queue (`/admin`) shows pending listings, masjid claims, and open reports.
- [ ] Approving a business moves it to `live` with `verified_at` timestamp; rejecting saves reason.
- [ ] Super admin sees the **Roles** tab and can promote/demote `user` ↔ `moderator` ↔ `admin`.
- [ ] Regular user **cannot** see `/admin` or change their own role (verified by `supabase/tests/rls_checks.sql`).

## 5. Responsive, Accessibility & Security
- [ ] Check `360 px`, `390 px`, `430 px`, and desktop (`1280 px` centered `480 px` column) — zero horizontal overflow.
- [ ] Keyboard tab navigation shows visible focus rings; all tap targets ≥ 44 px.
- [ ] Demo controls do **not** render in production (`npm run build && npm run start`).
- [ ] Confirm zero `sb_secret_` / `service_role` keys exist in repo or client bundle.
