# Internationalization (`messages/`)

Taawun ships English (`en.json`) in Phase 1 using `next-intl` client-side message loading.

Planned locale files (same key structure as `en.json`):
- `hi.json` — Hindi (Devanagari, `dir="ltr"`)
- `ur.json` — Urdu (Nastaliq, `dir="rtl"`)
- `mr.json` — Marathi (Devanagari, `dir="ltr"`)

All UI layouts use CSS logical properties (`ms-`, `me-`, `ps-`, `pe-`, `start`, `end`, `text-start`, `text-end`) so RTL (`ur`) works without redesign.
