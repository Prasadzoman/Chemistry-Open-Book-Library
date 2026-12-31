# Chemistry Open Book Digital Library — Admin Management System

A full-stack static frontend digital library built with **React + Vite + Tailwind CSS** and powered by **Supabase** (PostgreSQL, Auth, Row Level Security, and private Storage) for the **Department of Chemistry**.

Students browse, search, filter, and download published open-access textbooks and external resources without logging in. A single authorized Department administrator manages the entire collection through a protected dashboard — **no code edits or redeployment required**.

---

## Architecture Overview

| Layer | Technology | Purpose |
| --- | --- | --- |
| Frontend | React 18 + Vite 6 | Fast static SPA |
| Styling | Tailwind CSS 4 | Responsive academic design |
| Routing | React Router 6 | Public catalog & protected `/admin/*` routes |
| Charts | Recharts | Subject & course-level analytics |
| QR Codes | `qrcode` | Permanent HTTPS URL QR, Hi-Res PNG & A4 poster |
| Backend | Supabase | Free-tier cloud backend |
| Database | Supabase PostgreSQL | `categories`, `books`, `admin_users` + RLS |
| Auth | Supabase Auth | Email/password sign-in & password recovery |
| Storage | Supabase Storage | Private `chemistry-books` bucket (50 MB PDF limit) |
| Hosting | Vercel | Free static hosting with SPA rewrites (`vercel.json`) |

---

## Application Routes

| Route | Access | Description |
| --- | --- | --- |
| `/` | Public | Dynamic book catalog, search, subject & course filters, PDF downloads, external links, permanent QR code & A4 poster |
| `/admin/login` | Public | Admin login with show/hide password and Forgot Password flow |
| `/admin/reset-password` | Public (via email link) | Password recovery landing page |
| `/admin/dashboard` | Admin Only | Statistics cards, Recharts graphs, recently added books |
| `/admin/books` | Admin Only | Book management table (Edit, Delete, Preview, Publish/Unpublish) |
| `/admin/books/add` | Admin Only | Add book form with mutually exclusive PDF drag-and-drop (50 MB, progress bar) or HTTPS URL |
| `/admin/books/:id/edit` | Admin Only | Edit metadata or safely replace PDF (old file removed only after DB update succeeds) |
| `/admin/categories` | Admin Only | Manage subject categories (seeded with 9 Chemistry subjects) |
| `/admin/pdfs` | Admin Only | Browse stored PDFs, detect unlinked orphan files, clean up storage |
| `/admin/settings` | Admin Only | Admin account info, change password, QR poster shortcut, security overview |

---

## Security Design

1. **Two roles only:** Public visitors (unauthenticated read-only) and explicitly provisioned Administrators (`public.admin_users`).
2. **No public registration:** Disable public sign-up in Supabase Auth. There is no registration route or UI in this app.
3. **Database-enforced RLS:**
   - `public.categories`: Public `SELECT`; Admin-only `INSERT`/`UPDATE`/`DELETE`.
   - `public.books`: Public `SELECT` where `is_published = true` only; Admin-only `INSERT`/`UPDATE`/`DELETE`.
   - `public.admin_users`: Authenticated users can only `SELECT` their own row (`id = auth.uid()`). Client roles have **zero** `INSERT`, `UPDATE`, or `DELETE` permissions.
4. **Private Storage Bucket (`chemistry-books`):**
   - Configured as `public = false` so direct URL guessing cannot bypass RLS to access draft/unpublished PDFs.
   - Public visitors read **only** files linked to published books via short-lived signed URLs (`createSignedUrl`), strictly verified against the `storage.objects` RLS policy.
   - Server-side `file_size_limit = 52428800` (50 MB) and `allowed_mime_types` restrict uploads to PDFs and cover images (JPG/PNG/WebP).
   - Client-side validation checks `.pdf` extension, MIME type, 50 MB limit, and `%PDF-` magic bytes.
   - Every uploaded file gets a UUID-prefixed unique filename (`x-upsert: false`) so files cannot be accidentally overwritten.
5. **Key Hygiene:**
   - Only `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (publishable anon key) are used in the browser.
   - **Never** expose `service_role` in frontend code or Vercel `VITE_*` variables.
   - **Never** hardcode admin passwords anywhere in the repository.

---

## Step-by-Step Setup Guide

### 1. Local Installation

```bash
npm install
cp .env.example .env
```

(On Windows PowerShell: `Copy-Item .env.example .env`)

---

### 2. Create a Free Supabase Project

1. Sign in at [supabase.com](https://supabase.com) and click **New Project**.
2. Choose a project name (e.g., `chemistry-open-book-library`), a strong database password, and the nearest region.
3. Wait ~1–2 minutes for provisioning to finish.
4. Go to **Project Settings → API** and copy:
   - **Project URL** → `VITE_SUPABASE_URL`
   - **anon / public key** → `VITE_SUPABASE_ANON_KEY`

> Never copy the `service_role` key into `.env` or frontend code.

---

### 3. Run Database & Storage Migrations

Open **SQL Editor** in your Supabase Dashboard and execute these files **in exact order**:

1. [`supabase/migrations/001_initial_schema.sql`](supabase/migrations/001_initial_schema.sql)
   - Creates `categories` (and seeds all 9 Chemistry subjects), `admin_users`, and `books`.
   - Adds resource mutual-exclusivity checks, indexes, `updated_at` trigger, and `public.is_admin()`.
2. [`supabase/migrations/002_rls_policies.sql`](supabase/migrations/002_rls_policies.sql)
   - Enables RLS and applies strict policies and least-privilege grants.
3. [`supabase/migrations/003_storage_setup.sql`](supabase/migrations/003_storage_setup.sql)
   - Creates the private `chemistry-books` bucket (50 MB limit, PDF/image MIME restrictions) and storage RLS policies.

Verify:
- Under **Table Editor**, you should see `categories` (9 rows), `books` (0 rows), and `admin_users` (0 rows).
- Under **Storage**, you should see the private bucket **`chemistry-books`**.

---

### 4. Provision the First Administrator Account (Secure One-Time Setup)

1. In Supabase Dashboard, go to **Authentication → Providers → Email**:
   - Ensure **Enable Email provider** is ON.
2. Disable public sign-ups:
   - Go to **Authentication → Sign In / Providers** (or **Authentication → Settings** depending on dashboard version) and turn **OFF** *"Allow new users to sign up"*.
3. Create the administrator account manually:
   - Go to **Authentication → Users → Add user → Create new user**.
   - Enter the Department administrator's email and a strong unique password (at least 12+ characters).
   - Enable **Auto Confirm User** and click **Create user**.
4. Grant administrator privileges in **SQL Editor** (also documented in [`supabase/migrations/004_admin_setup_template.sql`](supabase/migrations/004_admin_setup_template.sql)):

```sql
INSERT INTO public.admin_users (id, role)
SELECT id, 'admin'
FROM auth.users
WHERE email = 'your-admin-email@college.edu'
ON CONFLICT (id) DO NOTHING;
```

5. Verify the record exists:

```sql
SELECT a.id, u.email, a.role, a.created_at
FROM public.admin_users a
JOIN auth.users u ON u.id = a.id;
```

6. Configure Password Reset Redirect URLs:
   - Go to **Authentication → URL Configuration**.
   - Set **Site URL** to your live Vercel URL (e.g. `https://chem-library.vercel.app`).
   - Add Redirect URLs:
     - `http://localhost:5173/admin/reset-password`
     - `https://your-live-domain.vercel.app/admin/reset-password`

---

### 5. Configure Environment Variables

Edit `.env` locally (never commit `.env` to Git):

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
VITE_PUBLIC_SITE_URL=https://your-live-domain.vercel.app
```

> **Note on QR Codes:** The QR code intentionally blocks `localhost` URLs so printed posters never break. Once you deploy to Vercel, set `VITE_PUBLIC_SITE_URL` to your permanent HTTPS URL.

Start local dev server:

```bash
npm run dev
```

---

### 6. Push to GitHub

```bash
git init
git add .
git commit -m "Initial Chemistry Open Book Library with Supabase Admin System"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/chemistry-open-book-library.git
git push -u origin main
```

Confirm `.env` is **not** committed (`.gitignore` excludes it automatically).

---

### 7. Deploy to Vercel (Free Tier)

1. Go to [vercel.com](https://vercel.com) → **Add New → Project**.
2. Import your GitHub repository.
3. Framework preset is automatically detected as **Vite**.
   - Build Command: `npm run build`
   - Output Directory: `dist`
4. Add **Environment Variables** in Vercel Project Settings:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `VITE_PUBLIC_SITE_URL` (set to your permanent `https://...vercel.app` or custom domain)
5. Click **Deploy**.
6. After deployment finishes, verify `VITE_PUBLIC_SITE_URL` matches the live HTTPS URL (redeploy once if you just added it so Vite embeds the variable at build time).

`vercel.json` is already included to rewrite all routes (`/admin/login`, `/admin/dashboard`, etc.) to `index.html` and add security headers.

---

## Final Testing Checklist (All 14 Scenarios)

Use this checklist after deploying and creating your administrator account:

1. **Public browsing:** Open `/` in an incognito window — confirm published books load dynamically by subject.
2. **PDF download:** Click **Download PDF** on a published book — confirm the signed URL downloads the `.pdf`.
3. **External URL:** Click **Open Book** on an external-link book — confirm it opens safely in a new tab.
4. **Draft isolation:** Create a draft (`is_published = false`) book as admin; open `/` in incognito — confirm it does NOT appear (and querying `books` with the anon key via REST returns only published rows).
5. **Admin route guard:** In incognito, navigate to `/admin/dashboard` — confirm redirect to `/admin/login`.
6. **Admin login:** Sign in at `/admin/login` with your provisioned account (also verify invalid password shows error and Forgot Password sends recovery email).
7. **Add PDF book:** At `/admin/books/add`, drag-and-drop a PDF (< 50 MB), confirm progress bar reaches 100%, save, and verify it appears in **Uploaded PDFs**.
8. **Add external link book:** Switch to **Option 2: External Book Link**, verify `http://` is rejected and `https://` succeeds.
9. **Edit book:** Edit title, edition, description, and category; confirm changes persist after reload.
10. **Replace PDF:** Upload a replacement PDF on an existing book; verify the old file is removed from **Uploaded PDFs** only after save succeeds.
11. **Delete book:** Click delete in `/admin/books`, confirm dialog, verify both the database row and storage PDF are removed.
12. **Live public updates:** Refresh `/` in incognito after adding/editing/publishing — changes appear immediately with zero redeployment.
13. **QR code:** Click **Library QR** on the deployed HTTPS site — confirm it encodes the permanent homepage URL, **Download Hi-Res PNG** downloads a crisp branded PNG, and **Print A4 Poster** formats cleanly for A4 printing.
14. **RLS enforcement:** Test unauthorized calls with the anon key (e.g., `POST`/`PATCH`/`DELETE` to `/rest/v1/books` or `/rest/v1/admin_users`, or attempting to sign a draft PDF path) — confirm Supabase rejects all of them with `401`/`403` / RLS violation.

---

## Troubleshooting

- **"Permanent Public HTTPS URL Required (Localhost Blocked)"** in QR modal: expected during `localhost` development. Set `VITE_PUBLIC_SITE_URL` to your deployed HTTPS URL.
- **Admin login says "Access denied":** the user exists in Supabase Auth, but their UUID is missing from `public.admin_users`. Run Step 4.4 in SQL Editor.
- **PDF upload fails with 403 / RLS error:** verify you ran `003_storage_setup.sql` and that your logged-in user is in `public.admin_users` with `role = 'admin'`.
- **404 on `/admin/dashboard` after refresh:** ensure `vercel.json` is deployed at the repository root.
