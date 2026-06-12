create table if not exists public.connector_tool_grants (
  id uuid primary key default gen_random_uuid(),
  connector_account_id uuid not null references public.connector_accounts(id) on delete cascade,
  tool_name text not null,
  approval_mode text not null default 'prompt'
    check (approval_mode in ('allow', 'prompt', 'deny')),
  granted_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (connector_account_id, tool_name)
);

create table if not exists public.connector_jobs (
  id uuid primary key default gen_random_uuid(),
  connector_account_id uuid references public.connector_accounts(id) on delete cascade,
  job_type text not null check (job_type in ('token_refresh', 'webhook', 'retry', 'health_check', 'credential_rotation')),
  status text not null default 'queued' check (status in ('queued', 'running', 'succeeded', 'failed', 'dead_letter')),
  idempotency_key text unique,
  attempt_count integer not null default 0 check (attempt_count >= 0),
  available_at timestamptz not null default now(),
  started_at timestamptz,
  completed_at timestamptz,
  last_error_code text,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.connector_audit_events (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid references public.profiles(id) on delete set null,
  organization_id uuid references public.organizations(id) on delete set null,
  connector_account_id uuid references public.connector_accounts(id) on delete set null,
  plugin_id uuid references public.plugin_catalog(id) on delete set null,
  event_type text not null,
  tool_name text,
  request_id text,
  outcome text not null check (outcome in ('allowed', 'denied', 'succeeded', 'failed')),
  error_code text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists connector_jobs_ready_idx
  on public.connector_jobs (status, available_at)
  where status in ('queued', 'failed');

create index if not exists connector_audit_owner_created_idx
  on public.connector_audit_events (profile_id, organization_id, created_at desc);

alter table public.connector_tool_grants enable row level security;
alter table public.connector_jobs enable row level security;
alter table public.connector_audit_events enable row level security;

-- Jobs are service-role only. Audit events and grants are exposed through authorization-aware
-- application APIs instead of direct table policies.
