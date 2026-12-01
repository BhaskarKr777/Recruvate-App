# Deploying HR's Universe (Supabase + Vercel / Cloudflare Pages)

Base44 SDK dependencies have been completely removed. The frontend now connects to **Supabase** (Postgres + Auth + Storage for CVs & Videos) and falls back to local demo mode when `.env` credentials are absent.

---

## 1. Set Up Supabase (Database, Auth & Storage)

1. Go to [supabase.com](https://supabase.com) and create a new project.
2. Open **SQL Editor → New Query**, paste the full contents of [`supabase/schema.sql`](supabase/schema.sql), and click **Run**.
   * This creates all 6 Postgres tables (`jobs`, `candidate_profiles`, `employer_profiles`, `applications`, `saved_jobs`, `notifications`), Row-Level Security (RLS) policies, and the `resumes` (private) + `videos` (public playback) Storage buckets.
3. *(Optional)* Under **Authentication → Providers**, enable **Email** (OTP/Magic Link + Password) and **Google OAuth**, and set your deployed site URL under **Authentication → URL Configuration → Site URL**.
4. Copy your **Project URL** and **anon public key** from **Project Settings → API**.

---

## 2. Configure Local Development

Create a `.env` file inside `Recruvate-App/` (copy `.env.example`):

```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
```

Run locally:
```bash
npm install
npm run dev
```

---

## 3. Deploy Frontend

### Option A: Vercel (Recommended — `vercel.json` is already included)
1. Push your repo to GitHub/GitLab.
2. Import the `Recruvate-App` directory in [vercel.com](https://vercel.com).
3. Add Environment Variables:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. Build Command: `npm run build` · Output Directory: `dist` → **Deploy**.

### Option B: Cloudflare Pages (`public/_redirects` is already included)
1. Connect your repo in Cloudflare Pages.
2. Root directory: `Recruvate-App` · Build command: `npm run build` · Output directory: `dist`.
3. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in Environment Variables → **Save and Deploy**.
