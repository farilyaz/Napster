create table if not exists public.connector_definitions (
  id uuid primary key default gen_random_uuid(),
  connector_key text not null unique,
  plugin_id uuid not null references public.plugin_catalog(id) on delete cascade,
  provider text not null,
  auth_type text not null check (auth_type in ('oauth2_pkce', 'oauth2', 'api_key', 'service_account', 'device_code', 'none')),
  authorization_url text,
  token_url text,
  revocation_url text,
  default_scopes text[] not null default '{}',
  official_docs_url text,
  status text not null default 'pending' check (status in ('pending', 'active', 'blocked', 'retired')),
  configuration jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.connector_accounts (
  id uuid primary key default gen_random_uuid(),
  connector_id uuid not null references public.connector_definitions(id) on delete restrict,
  profile_id uuid references public.profiles(id) on delete cascade,
  organization_id uuid references public.organizations(id) on delete cascade,
  provider_account_id text,
  display_name text,
  granted_scopes text[] not null default '{}',
  status text not null default 'pending'
    check (status in ('pending', 'active', 'reauthorization_required', 'revoked', 'error')),
  connected_at timestamptz,
  last_verified_at timestamptz,
  revoked_at timestamptz,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint connector_account_owner_check check (
    (profile_id is not null and organization_id is null)
    or (profile_id is null and organization_id is not null)
  )
);

create unique index if not exists connector_accounts_profile_provider_idx
  on public.connector_accounts (profile_id, connector_id, provider_account_id)
  where profile_id is not null and revoked_at is null;

create unique index if not exists connector_accounts_org_provider_idx
  on public.connector_accounts (organization_id, connector_id, provider_account_id)
  where organization_id is not null and revoked_at is null;

alter table public.connector_definitions enable row level security;
alter table public.connector_accounts enable row level security;

drop policy if exists "active_connector_definitions_read" on public.connector_definitions;
create policy "active_connector_definitions_read"
  on public.connector_definitions for select
  using (status = 'active');

drop policy if exists "connector_accounts_read_owner" on public.connector_accounts;
create policy "connector_accounts_read_owner"
  on public.connector_accounts for select
  using (
    profile_id = auth.uid()
    or exists (
      select 1 from public.organization_members member
      where member.organization_id = connector_accounts.organization_id
        and member.profile_id = auth.uid()
        and member.is_active
    )
  );
