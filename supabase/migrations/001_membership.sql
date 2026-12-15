-- Almoeen: pilot member data. Run once in a NEW project.
-- No paid entitlements, admin UI, or authoritative exam grades in this phase.
begin;
create table public.student_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(btrim(display_name)) between 1 and 100),
  created_at timestamptz not null default now()
);
create table public.practice_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  lesson_id smallint not null check (lesson_id between 1 and 9),
  kind text not null check (kind in ('full','repair')),
  correct smallint not null,
  total smallint not null check (total between 1 and 18),
  weak_topics text[] not null default '{}' check (cardinality(weak_topics) <= 10 and length(array_to_string(weak_topics,',')) <= 300),
  curriculum_version text not null default 'omdah-v3' check (curriculum_version = 'omdah-v3'),
  created_at timestamptz not null default now(),
  check (correct between 0 and total),
  check ((kind = 'full' and total = 18) or (kind = 'repair' and total <= 10))
);
create index practice_attempts_user_date_idx on public.practice_attempts(user_id, created_at desc);
alter table public.student_profiles enable row level security;
alter table public.practice_attempts enable row level security;
revoke all on public.student_profiles, public.practice_attempts from anon, authenticated;
grant select on public.student_profiles, public.practice_attempts to authenticated;
grant insert(user_id,display_name) on public.student_profiles to authenticated;
grant update(display_name) on public.student_profiles to authenticated;
grant insert(id,user_id,lesson_id,kind,correct,total,weak_topics) on public.practice_attempts to authenticated;
create policy profile_read_own on public.student_profiles for select to authenticated using ((select auth.uid()) = user_id);
create policy profile_insert_own on public.student_profiles for insert to authenticated with check ((select auth.uid()) = user_id);
create policy profile_update_own on public.student_profiles for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy attempt_read_own on public.practice_attempts for select to authenticated using ((select auth.uid()) = user_id);
create policy attempt_insert_own on public.practice_attempts for insert to authenticated with check ((select auth.uid()) = user_id);
commit;
