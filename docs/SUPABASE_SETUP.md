# Taawun — Supabase Setup Guide (Plain English)

**Estimated time:** 15 to 20 minutes.  
You do **not** need to write code for these steps. Follow them in order.

> [!IMPORTANT]
> Never paste or share your **Secret key** (formerly called `service_role` key). Taawun only needs the **Project URL** and the **Publishable key** (formerly called `anon` key).

---

## 1. Create a free Supabase account and project (3 min)
1. Go to [supabase.com](https://supabase.com) and click **Start your project**.
2. Sign in with GitHub or Email.
3. Click **New project**.
4. Enter:
   - **Name:** `taawun`
   - **Database Password:** click **Generate a password** and save it somewhere safe (like a password manager).
   - **Region:** pick the region closest to India (**South Asia (Mumbai)** / `ap-south-1`, if listed).
   - **Plan:** Free.
5. Click **Create new project** and wait about 1–2 minutes until the dashboard opens.

**How to confirm:** You see your project dashboard titled **taawun**.

---

## 2. Current free-plan pausing rule (1 min)
Based on Supabase’s current documentation: **free-plan projects are automatically paused after 7 days (1 week) of database inactivity** (Supabase emails you about a week before pausing, and you can unpause in the dashboard for up to 1 year). Step 8 below prevents unwanted pauses by calling the lightweight `ping()` database function twice a week through a scheduled GitHub Action.

---

## 3. Run the database script (3 min)
1. In the left sidebar of Supabase, click **SQL Editor**.
2. Click **New query**.
3. Open the file `supabase/setup.sql` from this project, copy **everything**, and paste it into the SQL Editor.
4. Click **Run** (bottom-right button).
5. Look at the result table at the bottom. You should see:
   - `rls_enabled_tables`: **22**
   - `categories_count`: **8**
   - `buckets_count`: **5**

**If there is an error:** Copy the red error message and reply with it so we can fix the SQL before moving forward. The script is safe to re-run.

*(Optional)* If you want a couple of fake Vasai-Virar masjids inside Supabase right away, you can also run `supabase/seed_demo.sql`.

---

## 4. Set up sign-in (5–8 min)
1. In the left sidebar, go to **Authentication → Providers**.
2. **Email:** Confirm Email is **enabled** (allows magic link / one-time code sign-in). Leave **Phone** sign-in **off** for now.
3. **Google Sign-In:**
   - Open [console.cloud.google.com](https://console.cloud.google.com) and create or pick a project named `Taawun`.
   - Go to **APIs & Services → OAuth consent screen**: choose **External**, fill in app name `Taawun` and your email, then save.
   - Go to **APIs & Services → Credentials → Create Credentials → OAuth client ID**.
   - Application type: **Web application**. Name: `Taawun Web`.
   - Back in Supabase (**Authentication → Providers → Google**), copy the exact **Callback URL (for OAuth)** shown there.
   - Paste that Callback URL into Google Cloud’s **Authorized redirect URIs**, and click **Create**.
   - Copy the **Client ID** and **Client Secret** from Google Cloud into Supabase’s Google provider settings, turn Google **ON**, and click **Save**.
4. In Supabase, go to **Authentication → URL Configuration**:
   - **Site URL:** `http://localhost:3000`
   - **Redirect URLs:** add `http://localhost:3000/**` (and later add `https://your-production-domain.com/**` when deployed).
   - Click **Save**.

---

## 5. Confirm storage buckets exist (1 min)
In the left sidebar, click **Storage**. Confirm you see these 5 buckets created by `setup.sql`:
- `business-photos` (public)
- `avatars` (public)
- `campaign-images` (public)
- `verification-docs` (private)
- `task-proofs` (private)

---

## 6. Copy two values into `.env.local` (2 min)
1. In Supabase, go to **Settings → API Keys** (note: Supabase updated its naming from legacy JWT `anon`/`service_role` keys to **Publishable** keys starting with `sb_publishable_...` and **Secret** keys starting with `sb_secret_...`).
2. Copy `.env.example` to `.env.local` in this project folder.
3. Fill in these two lines:
   ```env
   NEXT_PUBLIC_DATA_SOURCE=supabase
   NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
   ```
   *(If your dashboard shows the legacy `anon` public key instead, that works in the same variable.)*
4. **Never** put `sb_secret_...` or `service_role` in `.env.local` or anywhere in this repo.

---

## 7. Admin bootstrap (done in Phase 2)
Once Phase 2 connects sign-in: sign in to Taawun once with your own email, then open Supabase **SQL Editor** and run:
```sql
update public.profiles
set role = 'admin'
where id = (select id from auth.users where email = 'YOUR_EMAIL');
```

---

## 8. Keep-alive (optional, recommended for free plan)
In Phase 2, we will add `.github/workflows/keepalive.yml` to call `ping()` via the REST API twice a week. You will add two **Repository Secrets** in GitHub (**Settings → Secrets and variables → Actions**):
- `SUPABASE_URL` — your Project URL
- `SUPABASE_PUBLISHABLE_KEY` — your Publishable (`sb_publishable_...`) key

---

## 9. Later (optional)
- **OneSignal** for web push alerts.
- **Custom domain** for your production app.
- **Supabase Pro plan** once real community members depend on the app daily.

---

## 10. What to reply
Once steps **1 to 6** are complete, reply:

> **Supabase ready**

And Phase 2 will begin!
