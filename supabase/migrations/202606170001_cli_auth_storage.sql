-- CLI OAuth storage for Nap browser-to-CLI login.
--
-- The website auth routes expect these tables to exist when minting short-lived
-- authorization codes and rolling refresh-token backed CLI sessions.

create table if not exists public.cli_sessions (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  organization_id uuid references public.organizations(id) on delete set null,
  project_id uuid references public.projects(id) on delete set null,
  refresh_token_hash text unique,
  refresh_token_expires_at timestamptz,
  revoked_at timestamptz,
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  last_seen_at timestamptz,
  status text not null default 'active',
  auth_method text,
  metadata jsonb not null default '{}'::jsonb
);

alter table public.cli_sessions
  add column if not exists organization_id uuid references public.organizations(id) on delete set null,
  add column if not exists project_id uuid references public.projects(id) on delete set null,
  add column if not exists refresh_token_hash text unique,
  add column if not exists refresh_token_expires_at timestamptz,
  add column if not exists revoked_at timestamptz,
  add column if not exists started_at timestamptz not null default now(),
  add column if not exists ended_at timestamptz,
  add column if not exists last_seen_at timestamptz,
  add column if not exists status text not null default 'active',
  add column if not exists auth_method text,
  add column if not exists metadata jsonb not null default '{}'::jsonb;

create table if not exists public.cli_oauth_codes (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  code_hash text not null unique,
  client_id text not null,
  redirect_uri text not null,
  code_challenge text not null,
  code_challenge_method text not null default 'S256',
  state text,
  scope text,
  expires_at timestamptz not null,
  consumed_at timestamptz,
  created_at timestamptz not null default now(),
  metadata jsonb not null default '{}'::jsonb
);

create index if not exists cli_oauth_codes_profile_created_idx
  on public.cli_oauth_codes (profile_id, created_at desc);

create index if not exists cli_oauth_codes_expires_idx
  on public.cli_oauth_codes (expires_at);

create index if not exists cli_sessions_refresh_expires_idx
  on public.cli_sessions (refresh_token_expires_at);

alter table public.cli_sessions enable row level security;
alter table public.cli_oauth_codes enable row level security;

drop policy if exists "cli_sessions_select_own" on public.cli_sessions;
create policy "cli_sessions_select_own" on public.cli_sessions for select using (
  profile_id = auth.uid()
);

drop policy if exists "cli_sessions_insert_own" on public.cli_sessions;
create policy "cli_sessions_insert_own" on public.cli_sessions for insert with check (
  profile_id = auth.uid()
);

drop policy if exists "cli_sessions_update_own" on public.cli_sessions;
create policy "cli_sessions_update_own" on public.cli_sessions for update using (
  profile_id = auth.uid()
) with check (
  profile_id = auth.uid()
);
