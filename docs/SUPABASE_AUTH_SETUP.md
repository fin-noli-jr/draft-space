# DraftSpace — Supabase Auth & Cloud Save Setup Guide

DraftSpace uses **Supabase Auth** (`@supabase/ssr`) and **Postgres** with strict Row Level Security (RLS) to gate `/studio` behind Google OAuth or verified Email + Password sign-in while keeping `/` public. Local **IndexedDB** serves as an offline cache and one-click migration source.

> **Fail-Closed Notice:** Until `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` are configured in `.env.local` (or Vercel), `/studio` redirects safely to `/login?error=auth_not_configured`. Public routes (`/`, `/login`, `/signup`) and `npm.cmd run build` continue to work cleanly.

---

## 1. Create a Supabase Project

1. Go to [supabase.com/dashboard](https://supabase.com/dashboard) and sign in with your **Personal** account.
2. Click **New project**, pick a name (e.g. `draft-space`), choose the closest region, and set a strong database password.
3. Once provisioned, open **Project Settings → API** and copy:
   - **Project URL** (`https://<your-project-ref>.supabase.co`)
   - **Publishable key** (`sb_publishable_...`) — *never* expose the secret / `service_role` key in Next.js client code.

---

## 2. Run the Database Migration

1. Open **SQL Editor → New query** in the Supabase Dashboard.
2. Paste the full contents of [`supabase/migrations/20261229000000_draftspace_auth_and_projects.sql`](../supabase/migrations/20261229000000_draftspace_auth_and_projects.sql).
3. Click **Run**.
4. Confirm in **Table Editor** that `public.profiles` and `public.projects` exist and both show **RLS Enabled**.

*(Alternatively, with the Supabase CLI linked to your project: `supabase db push`.)*

---

## 3. Configure Auth URLs & Email Templates

1. Open **Authentication → URL Configuration**:
   - **Site URL**: `https://<your-vercel-domain>` (or `http://localhost:3000` while developing locally)
   - **Additional Redirect URLs**:
     - `http://localhost:3000/auth/callback`
     - `http://localhost:3000/auth/confirm`
     - `https://<your-vercel-domain>/auth/callback`
     - `https://<your-vercel-domain>/auth/confirm`
2. Open **Authentication → Email Templates**:
   - **Confirm signup** — update the confirmation link to:
     ```html
     <a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email">Confirm your email</a>
     ```
   - **Reset password** — update the recovery link to:
     ```html
     <a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery">Reset password</a>
     ```
   *(Using `token_hash` via `/auth/confirm` ensures email links work cleanly even when opened in a different browser tab or device.)*

---

## 4. Enable Google OAuth (Optional)

1. In [Google Cloud Console](https://console.cloud.google.com/apis/credentials):
   - Create or select a project and configure the **OAuth consent screen**.
   - Create an **OAuth client ID** (`Web application`).
   - Add your **Authorized redirect URI** from Supabase (**Authentication → Providers → Google**), shaped like:
     ```text
     https://<your-project-ref>.supabase.co/auth/v1/callback
     ```
2. Copy the **Client ID** and **Client Secret** into **Supabase → Authentication → Providers → Google**, toggle **Enable**, and click **Save**.

---

## 5. Set Environment Variables

### Local Development (`.env.local`)
Copy `.env.example` to `.env.local` (never commit `.env.local`):

```bash
NEXT_PUBLIC_SUPABASE_URL=https://<your-project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_<your-key>
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

Restart the dev server (`npm.cmd run dev`) or rebuild (`npm.cmd run build`) so `next.config.mjs` includes your exact Supabase origin in the `Content-Security-Policy` `connect-src` header.

### Vercel Production Deployment
1. Open **Vercel Project → Settings → Environment Variables**.
2. Add the same three keys for **Production** (and **Preview** if desired):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   - `NEXT_PUBLIC_SITE_URL` = `https://<your-vercel-domain>`
3. **Redeploy** after adding env vars — CSP headers are generated at build/deploy time from `NEXT_PUBLIC_SUPABASE_URL`.

---

## 6. Troubleshooting

- **Browser reports CSP blocking `*.supabase.co`:** Confirm `NEXT_PUBLIC_SUPABASE_URL` is a valid `https://...` URL and restart/redeploy so `next.config.mjs` picks up its exact origin in `connect-src`.
- **Google OAuth returns `redirect_uri_mismatch`:** Double-check that Google Cloud Console has the **Supabase** callback URL (`https://<project-ref>.supabase.co/auth/v1/callback`), while Supabase Dashboard has your **app** URLs (`/auth/callback`).
- **Email confirmation link shows "Invalid or expired link":** Ensure the **Confirm signup** email template uses `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email` (not `{{ .ConfirmationURL }}`).
- **`/studio` redirects to `/login?error=auth_not_configured`:** Expected when `NEXT_PUBLIC_SUPABASE_URL` or `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` are missing — DraftSpace fails closed to protect `/studio` until Supabase env vars are configured.
