-- LabTrack database for Supabase.
-- Run once in Supabase: SQL Editor -> New query -> paste this file -> Run.
-- Then change the professor code (see "app_settings" below).

-- ---------------------------------------------------------------------------
-- Settings that the browser must never read.
-- ---------------------------------------------------------------------------
create table if not exists public.app_settings (
  key text primary key,
  value text not null
);

alter table public.app_settings enable row level security;
-- No policies: only database functions (security definer) can read it.

insert into public.app_settings (key, value) values
  ('professor_code', 'NDRYSHOJE-KETE-KOD'),
  -- Set to e.g. 'uni-pr.edu' to accept only that email domain. Empty = anyone.
  ('allowed_email_domain', '')
on conflict (key) do nothing;

-- ---------------------------------------------------------------------------
-- Profiles: one row per account, created automatically on sign-up.
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  first_name text not null default '',
  last_name text not null default '',
  role text not null default 'student' check (role in ('student', 'professor')),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create or replace function public.is_professor()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'professor');
$$;

create or replace function public.check_professor_code(code text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from app_settings where key = 'professor_code' and value = code);
$$;

grant execute on function public.check_professor_code(text) to anon, authenticated;

-- Used after Google sign-in, which cannot carry the chosen role.
create or replace function public.claim_professor(code text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.check_professor_code(code) then
    return false;
  end if;
  update profiles set role = 'professor' where id = auth.uid();
  return true;
end;
$$;

grant execute on function public.claim_professor(text) to authenticated;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  full_name text := trim(coalesce(meta ->> 'full_name', meta ->> 'name', ''));
  domain text;
  wants_professor boolean;
begin
  select value into domain from app_settings where key = 'allowed_email_domain';
  if coalesce(domain, '') <> '' and lower(new.email) not like ('%@' || lower(domain)) then
    raise exception 'EMAIL_DOMAIN_NOT_ALLOWED';
  end if;

  wants_professor := meta ->> 'role' = 'professor'
    and public.check_professor_code(coalesce(meta ->> 'professor_code', ''));

  insert into profiles (id, email, first_name, last_name, role)
  values (
    new.id,
    new.email,
    coalesce(nullif(meta ->> 'first_name', ''), split_part(full_name, ' ', 1)),
    coalesce(
      nullif(meta ->> 'last_name', ''),
      case when strpos(full_name, ' ') > 0 then substr(full_name, strpos(full_name, ' ') + 1) else '' end
    ),
    case when wants_professor then 'professor' else 'student' end
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

drop policy if exists "profiles: read" on public.profiles;
create policy "profiles: read" on public.profiles
  for select to authenticated
  using (id = auth.uid() or role = 'professor' or public.is_professor());

-- ---------------------------------------------------------------------------
-- Events: the append-only log of scans, loans and requests.
-- There are no update or delete policies, so history cannot be rewritten.
-- ---------------------------------------------------------------------------
create table if not exists public.events (
  id text primary key,
  type text not null,
  at timestamptz not null,
  student_id uuid references public.profiles (id),
  created_by uuid not null default auth.uid() references public.profiles (id),
  data jsonb not null,
  created_at timestamptz not null default now()
);

create index if not exists events_at_idx on public.events (at);

alter table public.events enable row level security;

drop policy if exists "events: read" on public.events;
create policy "events: read" on public.events
  for select to authenticated
  using (true);

drop policy if exists "events: professor writes" on public.events;
create policy "events: professor writes" on public.events
  for insert to authenticated
  with check (public.is_professor() and created_by = auth.uid());

drop policy if exists "events: student requests" on public.events;
create policy "events: student requests" on public.events
  for insert to authenticated
  with check (
    type = 'loan_requested'
    and created_by = auth.uid()
    and student_id = auth.uid()
    and data ->> 'studentId' = auth.uid()::text
  );

-- Students take or return an item themselves by scanning its tag.
drop policy if exists "events: student self-service" on public.events;
create policy "events: student self-service" on public.events
  for insert to authenticated
  with check (
    created_by = auth.uid()
    and data ->> 'by' = auth.uid()::text
    and (
      (type = 'loan_created' and student_id = auth.uid() and data ->> 'studentId' = auth.uid()::text)
      or (
        type in ('checkout_scan', 'return_scan')
        and exists (
          select 1 from public.events l
          where l.type = 'loan_created'
            and l.student_id = auth.uid()
            and l.data ->> 'loanId' = events.data ->> 'loanId'
        )
      )
      or (
        type = 'zone_scan'
        and exists (
          select 1 from public.events r
          where r.type = 'return_scan'
            and r.created_by = auth.uid()
            and r.data ->> 'equipmentId' = events.data ->> 'equipmentId'
        )
      )
    )
  );

-- Live updates in every open browser.
do $$
begin
  alter publication supabase_realtime add table public.events;
exception when duplicate_object then null;
end;
$$;
