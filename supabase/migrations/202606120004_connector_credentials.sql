create table if not exists public.connector_oauth_transactions (
  id uuid primary key default gen_random_uuid(),
  connector_id uuid not null references public.connector_definitions(id) on delete cascade,
  profile_id uuid references public.profiles(id) on delete cascade,
  organization_id uuid references public.organizations(id) on delete cascade,
  state_hash text not null unique,
  pkce_verifier_ciphertext bytea,
  redirect_uri text not null,
  requested_scopes text[] not null default '{}',
  return_uri text,
  expires_at timestamptz not null,
  consumed_at timestamptz,
  created_at timestamptz not null default now(),
  constraint connector_oauth_owner_check check (
    (profile_id is not null and organization_id is null)
    or (profile_id is null and organization_id is not null)
  )
);

create index if not exists connector_oauth_transactions_expiry_idx
  on public.connector_oauth_transactions (expires_at)
  where consumed_at is null;

create table if not exists public.connector_credentials (
  id uuid primary key default gen_random_uuid(),
  connector_account_id uuid not null unique references public.connector_accounts(id) on delete cascade,
  ciphertext bytea not null,
  encrypted_data_key bytea not null,
  nonce bytea not null,
  encryption_algorithm text not null default 'AES-256-GCM',
  kms_key_id text not null,
  credential_version integer not null default 1 check (credential_version > 0),
  expires_at timestamptz,
  refresh_after timestamptz,
  rotated_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.connector_oauth_transactions enable row level security;
alter table public.connector_credentials enable row level security;

-- OAuth transactions and encrypted credentials are service-role only. No user-facing RLS
-- policies are intentionally defined for either table.
