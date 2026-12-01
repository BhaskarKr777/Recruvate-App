-- ============================================================================
-- HR's Universe (Recruvate) — Supabase Postgres & Storage Schema
-- Run this once in: Supabase Dashboard -> SQL Editor -> New Query
-- ============================================================================

-- 1. TABLES ------------------------------------------------------------------

create table if not exists public.jobs (
  id text primary key,
  created_date timestamptz not null default now(),
  updated_date timestamptz,
  created_by_id text,
  title text not null,
  company text,
  department text,
  location text,
  type text,
  salary_range text,
  skills jsonb default '[]'::jsonb,
  description text,
  open_positions integer default 1,
  experience_level text,
  experience_required text,
  work_mode text,
  deadline text,
  is_active boolean not null default true,
  views_count integer default 0,
  applicants_count integer default 0,
  has_video boolean default false,
  video_url text,
  video_pitch_url text,
  video_duration text,
  recruiter_video_title text
);

create table if not exists public.candidate_profiles (
  id text primary key,
  created_date timestamptz not null default now(),
  updated_date timestamptz,
  created_by_id text not null,
  email text,
  phone text,
  full_name text,
  numeric_id text,
  department text,
  location text,
  resume_file_uri text,
  resume_file_name text,
  resume_updated_date text,
  reminder_dismissed_at timestamptz,
  linkedin text,
  instagram text,
  facebook text,
  threads text,
  intro_video_uri text,
  intro_video_duration numeric,
  intro_video_quality text,
  onboarding_complete boolean not null default false
);

create table if not exists public.employer_profiles (
  id text primary key,
  created_date timestamptz not null default now(),
  updated_date timestamptz,
  created_by_id text,
  company_name text,
  full_name text,
  role_title text,
  industry text,
  company_size text,
  location text,
  website text,
  work_email text,
  company_intro_video_uri text,
  company_intro_video_duration numeric,
  onboarding_complete boolean not null default false,
  verified boolean not null default false
);

create table if not exists public.applications (
  id text primary key,
  created_date timestamptz not null default now(),
  updated_date timestamptz,
  created_by_id text,
  job_id text,
  job_title text,
  company text,
  department text,
  location text,
  candidate_name text,
  candidate_email text,
  candidate_phone text,
  qualification text,
  industry text,
  current_org text,
  skills jsonb default '[]'::jsonb,
  experience_years numeric,
  current_ctc numeric,
  notice_period text,
  ats_score integer,
  match_score integer,
  can_join_by text,
  preferred_location text,
  status text not null default 'applied',
  applied_at timestamptz default now(),
  video_url text,
  video_pitch_url text,
  video_duration text,
  cv_url text,
  resume_url text,
  resume_name text
);

create table if not exists public.saved_jobs (
  id text primary key,
  created_date timestamptz not null default now(),
  updated_date timestamptz,
  created_by_id text not null,
  job_id text not null,
  job_title text,
  company text
);

create table if not exists public.notifications (
  id text primary key,
  created_date timestamptz not null default now(),
  updated_date timestamptz,
  created_by_id text not null,
  title text not null,
  message text,
  type text,
  read boolean not null default false
);

-- Indexes for common filters
create index if not exists idx_jobs_active on public.jobs (is_active, created_date desc);
create index if not exists idx_cand_profiles_owner on public.candidate_profiles (created_by_id);
create index if not exists idx_applications_owner on public.applications (created_by_id);
create index if not exists idx_applications_job on public.applications (job_id);
create index if not exists idx_saved_jobs_owner on public.saved_jobs (created_by_id);
create index if not exists idx_notifications_owner on public.notifications (created_by_id);

-- 2. ROW LEVEL SECURITY (RLS) & API GRANTS -----------------------------------

grant usage on schema public to anon, authenticated;
grant select on public.jobs to anon;
grant select, insert, update, delete on
  public.jobs,
  public.candidate_profiles,
  public.employer_profiles,
  public.applications,
  public.saved_jobs,
  public.notifications
to authenticated;

alter table public.jobs enable row level security;
alter table public.candidate_profiles enable row level security;
alter table public.employer_profiles enable row level security;
alter table public.applications enable row level security;
alter table public.saved_jobs enable row level security;
alter table public.notifications enable row level security;

-- Helper: treat authenticated employers cleanly via auth metadata role
create or replace function public.is_employer()
returns boolean
language sql
stable
as $$
  select coalesce((auth.jwt() -> 'user_metadata' ->> 'role') = 'employer', false);
$$;

grant execute on function public.is_employer() to anon, authenticated;

-- Jobs: everyone can read active jobs; authenticated employers can create/update
drop policy if exists "Anyone can read jobs" on public.jobs;
create policy "Anyone can read jobs"
  on public.jobs for select using (true);

drop policy if exists "Authenticated employers can insert jobs" on public.jobs;
create policy "Authenticated employers can insert jobs"
  on public.jobs for insert to authenticated
  with check (public.is_employer() or auth.uid()::text = created_by_id);

drop policy if exists "Authenticated employers can update jobs" on public.jobs;
create policy "Authenticated employers can update jobs"
  on public.jobs for update to authenticated
  using (public.is_employer() or auth.uid()::text = created_by_id);

drop policy if exists "Authenticated employers can delete jobs" on public.jobs;
create policy "Authenticated employers can delete jobs"
  on public.jobs for delete to authenticated
  using (public.is_employer() or auth.uid()::text = created_by_id);

-- Candidate Profiles: candidates manage their own row; employers can view profiles
drop policy if exists "Candidate manages own profile" on public.candidate_profiles;
create policy "Candidate manages own profile"
  on public.candidate_profiles for all to authenticated
  using (auth.uid()::text = created_by_id or public.is_employer())
  with check (auth.uid()::text = created_by_id);

-- Employer Profiles: employers manage their own profile
drop policy if exists "Authenticated read employer profiles" on public.employer_profiles;
create policy "Authenticated read employer profiles"
  on public.employer_profiles for select to authenticated using (true);

drop policy if exists "Employer manages own profile" on public.employer_profiles;
create policy "Employer manages own profile"
  on public.employer_profiles for all to authenticated
  using (auth.uid()::text = created_by_id or public.is_employer())
  with check (auth.uid()::text = created_by_id or public.is_employer());

-- Applications: candidate creates & reads own; employers read & update pipeline stage
drop policy if exists "Candidate reads own or employer reads all applications" on public.applications;
create policy "Candidate reads own or employer reads all applications"
  on public.applications for select to authenticated
  using (auth.uid()::text = created_by_id or public.is_employer());

drop policy if exists "Candidate inserts own application" on public.applications;
create policy "Candidate inserts own application"
  on public.applications for insert to authenticated
  with check (auth.uid()::text = created_by_id);

drop policy if exists "Employers update application status" on public.applications;
create policy "Employers update application status"
  on public.applications for update to authenticated
  using (public.is_employer() or auth.uid()::text = created_by_id);

-- Saved Jobs: owner only
drop policy if exists "Candidate manages saved jobs" on public.saved_jobs;
create policy "Candidate manages saved jobs"
  on public.saved_jobs for all to authenticated
  using (auth.uid()::text = created_by_id)
  with check (auth.uid()::text = created_by_id);

-- Notifications: owner only
drop policy if exists "User manages own notifications" on public.notifications;
create policy "User manages own notifications"
  on public.notifications for all to authenticated
  using (auth.uid()::text = created_by_id)
  with check (auth.uid()::text = created_by_id);

-- 3. STORAGE BUCKETS (resumes = private, videos = public streaming) ----------

insert into storage.buckets (id, name, public)
values ('resumes', 'resumes', false)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('videos', 'videos', true)
on conflict (id) do nothing;

-- Authenticated users can upload into their own <uid>/ folder in resumes & videos
drop policy if exists "Users upload own resumes" on storage.objects;
create policy "Users upload own resumes"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'resumes' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "Owners and employers read resumes" on storage.objects;
create policy "Owners and employers read resumes"
  on storage.objects for select to authenticated
  using (bucket_id = 'resumes' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_employer()));

drop policy if exists "Users upload own videos" on storage.objects;
create policy "Users upload own videos"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'videos' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "Public read videos" on storage.objects;
create policy "Public read videos"
  on storage.objects for select
  using (bucket_id = 'videos');

-- 4. REALTIME PUBLICATION (live sync for jobs & applications) ----------------

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'jobs'
  ) then
    alter publication supabase_realtime add table public.jobs;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'applications'
  ) then
    alter publication supabase_realtime add table public.applications;
  end if;
end $$;
