-- Nap Code production Supabase schema
-- Generated: 2026-05-24
--
-- Purpose:
-- This is the single source-of-truth SQL document for rebuilding the Nap Code
-- Supabase database objects used by the website, dashboard, authentication sync,
-- canonical same-email accounts, profile avatar storage, organisations,
-- invitations, billing, payments, token tracking, and CLI usage.
--
-- How to use:
-- 1. Use this on a fresh Supabase project, or after intentionally cleaning old
--    public schema objects.
-- 2. Run it from the Supabase SQL editor or through the Supabase CLI.
-- 3. This file is the single Supabase SQL source of truth in this repo.
--    Apply this file when rebuilding or updating the Supabase database.
--
-- Safety note:
-- This is a full rebuild document. Do not run it blindly over valuable production data.
-- Most statements are idempotent, but seed/update statements can modify plan and
-- account metadata.
--
-- Optional destructive reset, only if you intentionally want to wipe the public
-- schema before rebuilding. Leave this commented for normal use.
--
-- drop schema if exists public cascade;
-- create schema public;
-- grant usage on schema public to postgres, anon, authenticated, service_role;
-- grant all on schema public to postgres, service_role;
-- alter default privileges in schema public grant all on tables to postgres, anon, authenticated, service_role;
-- alter default privileges in schema public grant all on functions to postgres, anon, authenticated, service_role;
-- alter default privileges in schema public grant all on sequences to postgres, anon, authenticated, service_role;

begin;


-- -----------------------------------------------------------------------------
-- Core Nap CLI billing architecture
-- -----------------------------------------------------------------------------

-- Nap CLI Supabase architecture
-- Covers website auth users, individual accounts, organizations, seats,
-- subscriptions, Razorpay payments, token balances, usage tracking,
-- CLI sessions/devices, projects, and agent runs.

create extension if not exists pgcrypto;

-- -----------------------------------------------------------------------------
-- Types
-- -----------------------------------------------------------------------------

do $$ begin
  create type public.account_kind as enum ('individual', 'organization');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.org_role as enum ('owner', 'admin', 'member', 'billing');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.subscription_status as enum ('trialing', 'active', 'past_due', 'paused', 'cancelled', 'expired', 'incomplete');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.payment_status as enum ('created', 'authorized', 'captured', 'failed', 'refunded', 'cancelled');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.token_ledger_reason as enum ('grant', 'usage', 'refund', 'adjustment', 'expiry', 'payment');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.cli_run_status as enum ('queued', 'running', 'completed', 'failed', 'cancelled');
exception when duplicate_object then null; end $$;

-- -----------------------------------------------------------------------------
-- Shared updated_at trigger
-- -----------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- Auth profile and individual account
-- -----------------------------------------------------------------------------

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text,
  avatar_url text,
  default_account_kind public.account_kind not null default 'individual',
  default_organization_id uuid,
  timezone text not null default 'UTC',
  country text,
  metadata jsonb not null default '{}'::jsonb,
  last_login_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.individual_accounts (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null unique references public.profiles(id) on delete cascade,
  display_name text,
  billing_email text,
  plan_slug text not null default 'hobby',
  subscription_status public.subscription_status not null default 'incomplete',
  billing_anchor_day int check (billing_anchor_day between 1 and 31),
  current_period_start timestamptz,
  current_period_end timestamptz,
  next_billing_at timestamptz,
  included_tokens bigint not null default 0,
  purchased_tokens bigint not null default 0,
  used_tokens bigint not null default 0,
  remaining_tokens bigint generated always as (greatest((included_tokens + purchased_tokens - used_tokens), 0)) stored,
  monthly_action_limit int,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- Organizations and seats
-- -----------------------------------------------------------------------------

create table if not exists public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text unique,
  admin_profile_id uuid not null references public.profiles(id),
  billing_email text,
  money_per_seat_cents int not null default 0 check (money_per_seat_cents >= 0),
  seat_count int not null default 1 check (seat_count >= 1),
  plan_slug text not null default 'enterprise',
  subscription_status public.subscription_status not null default 'incomplete',
  billing_anchor_day int check (billing_anchor_day between 1 and 31),
  current_period_start timestamptz,
  current_period_end timestamptz,
  next_billing_at timestamptz,
  included_tokens bigint not null default 0,
  purchased_tokens bigint not null default 0,
  used_tokens bigint not null default 0,
  remaining_tokens bigint generated always as (greatest((included_tokens + purchased_tokens - used_tokens), 0)) stored,
  monthly_action_limit int,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles
  add constraint profiles_default_organization_fk
  foreign key (default_organization_id) references public.organizations(id) on delete set null;

create table if not exists public.organization_members (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  individual_account_id uuid references public.individual_accounts(id) on delete set null,
  role public.org_role not null default 'member',
  seat_index int,
  seat_price_cents int,
  is_active boolean not null default true,
  invited_by uuid references public.profiles(id) on delete set null,
  invited_at timestamptz,
  joined_at timestamptz,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, profile_id)
);

-- -----------------------------------------------------------------------------
-- Plans, subscriptions, billing periods, and Razorpay payments
-- -----------------------------------------------------------------------------

create table if not exists public.plans (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  account_kind public.account_kind not null,
  price_cents int not null default 0 check (price_cents >= 0),
  currency text not null default 'USD',
  interval text not null default 'month',
  included_tokens bigint not null default 0,
  monthly_action_limit int,
  seat_based boolean not null default false,
  active boolean not null default true,
  razorpay_plan_id text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  account_kind public.account_kind not null,
  profile_id uuid references public.profiles(id) on delete cascade,
  organization_id uuid references public.organizations(id) on delete cascade,
  plan_id uuid not null references public.plans(id),
  status public.subscription_status not null default 'incomplete',
  seats int not null default 1 check (seats >= 1),
  amount_cents int not null default 0 check (amount_cents >= 0),
  currency text not null default 'USD',
  current_period_start timestamptz,
  current_period_end timestamptz,
  next_billing_at timestamptz,
  cancel_at_period_end boolean not null default false,
  razorpay_customer_id text,
  razorpay_subscription_id text,
  latest_razorpay_order_id text,
  latest_razorpay_payment_id text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint subscription_owner_check check (
    (account_kind = 'individual' and profile_id is not null and organization_id is null)
    or
    (account_kind = 'organization' and organization_id is not null)
  )
);

create table if not exists public.billing_periods (
  id uuid primary key default gen_random_uuid(),
  subscription_id uuid not null references public.subscriptions(id) on delete cascade,
  account_kind public.account_kind not null,
  profile_id uuid references public.profiles(id) on delete cascade,
  organization_id uuid references public.organizations(id) on delete cascade,
  period_start timestamptz not null,
  period_end timestamptz not null,
  billing_date date,
  amount_due_cents int not null default 0,
  amount_paid_cents int not null default 0,
  tokens_included bigint not null default 0,
  tokens_used bigint not null default 0,
  action_count int not null default 0,
  status text not null default 'open',
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  subscription_id uuid references public.subscriptions(id) on delete set null,
  billing_period_id uuid references public.billing_periods(id) on delete set null,
  account_kind public.account_kind not null,
  profile_id uuid references public.profiles(id) on delete set null,
  organization_id uuid references public.organizations(id) on delete set null,
  plan_id uuid references public.plans(id) on delete set null,
  status public.payment_status not null default 'created',
  provider text not null default 'razorpay',
  amount_cents int not null check (amount_cents >= 0),
  currency text not null default 'USD',
  seats int not null default 1,
  razorpay_order_id text unique,
  razorpay_payment_id text unique,
  razorpay_invoice_id text,
  razorpay_signature text,
  paid_at timestamptz,
  failure_code text,
  failure_reason text,
  raw_payload jsonb not null default '{}'::jsonb,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- Token accounting and usage tracking
-- -----------------------------------------------------------------------------

create table if not exists public.token_ledger (
  id uuid primary key default gen_random_uuid(),
  account_kind public.account_kind not null,
  profile_id uuid references public.profiles(id) on delete cascade,
  organization_id uuid references public.organizations(id) on delete cascade,
  subscription_id uuid references public.subscriptions(id) on delete set null,
  billing_period_id uuid references public.billing_periods(id) on delete set null,
  payment_id uuid references public.payments(id) on delete set null,
  usage_event_id uuid,
  reason public.token_ledger_reason not null,
  tokens_delta bigint not null,
  balance_after bigint,
  description text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint token_ledger_owner_check check (
    (account_kind = 'individual' and profile_id is not null and organization_id is null)
    or
    (account_kind = 'organization' and organization_id is not null)
  )
);

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  account_kind public.account_kind not null,
  profile_id uuid references public.profiles(id) on delete cascade,
  organization_id uuid references public.organizations(id) on delete cascade,
  name text not null,
  repo_url text,
  repo_hash text,
  default_branch text,
  local_path_hash text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.cli_devices (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  organization_id uuid references public.organizations(id) on delete set null,
  device_name text,
  machine_fingerprint_hash text not null,
  os text,
  arch text,
  nap_cli_version text,
  last_ip inet,
  last_seen_at timestamptz,
  revoked_at timestamptz,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (profile_id, machine_fingerprint_hash)
);

create table if not exists public.cli_sessions (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  organization_id uuid references public.organizations(id) on delete set null,
  device_id uuid references public.cli_devices(id) on delete set null,
  project_id uuid references public.projects(id) on delete set null,
  refresh_token_hash text unique,
  -- null means a rolling CLI session that is valid until logout, revoke, or account deletion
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
  add column if not exists refresh_token_hash text unique,
  add column if not exists refresh_token_expires_at timestamptz,
  add column if not exists revoked_at timestamptz;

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

create table if not exists public.usage_events (
  id uuid primary key default gen_random_uuid(),
  account_kind public.account_kind not null,
  profile_id uuid references public.profiles(id) on delete cascade,
  organization_id uuid references public.organizations(id) on delete cascade,
  organization_member_id uuid references public.organization_members(id) on delete set null,
  subscription_id uuid references public.subscriptions(id) on delete set null,
  billing_period_id uuid references public.billing_periods(id) on delete set null,
  project_id uuid references public.projects(id) on delete set null,
  cli_session_id uuid references public.cli_sessions(id) on delete set null,
  device_id uuid references public.cli_devices(id) on delete set null,
  run_id uuid,
  event_type text not null default 'agent_action',
  command text,
  model_provider text,
  model_name text,
  reasoning_effort text,
  input_tokens bigint not null default 0,
  output_tokens bigint not null default 0,
  cached_tokens bigint not null default 0,
  total_tokens bigint generated always as (input_tokens + output_tokens + cached_tokens) stored,
  billable_tokens bigint not null default 0,
  cost_cents numeric(12,4) not null default 0,
  duration_ms int,
  files_read int not null default 0,
  files_changed int not null default 0,
  commands_run int not null default 0,
  tests_run int not null default 0,
  security_review boolean not null default false,
  risk_level text,
  status public.cli_run_status not null default 'completed',
  error_message text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint usage_events_owner_check check (
    (account_kind = 'individual' and profile_id is not null and organization_id is null)
    or
    (account_kind = 'organization' and organization_id is not null)
  )
);

create table if not exists public.agent_runs (
  id uuid primary key default gen_random_uuid(),
  account_kind public.account_kind not null,
  profile_id uuid references public.profiles(id) on delete cascade,
  organization_id uuid references public.organizations(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  cli_session_id uuid references public.cli_sessions(id) on delete set null,
  parent_run_id uuid references public.agent_runs(id) on delete set null,
  title text,
  prompt_summary text,
  status public.cli_run_status not null default 'queued',
  model_provider text,
  model_name text,
  reasoning_effort text,
  started_at timestamptz,
  completed_at timestamptz,
  input_tokens bigint not null default 0,
  output_tokens bigint not null default 0,
  billable_tokens bigint not null default 0,
  cost_cents numeric(12,4) not null default 0,
  files_changed int not null default 0,
  tests_run int not null default 0,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.token_ledger
  add constraint token_ledger_usage_event_fk
  foreign key (usage_event_id) references public.usage_events(id) on delete set null;

alter table public.usage_events
  add constraint usage_events_run_fk
  foreign key (run_id) references public.agent_runs(id) on delete set null;

create table if not exists public.usage_rollups_daily (
  id uuid primary key default gen_random_uuid(),
  account_kind public.account_kind not null,
  profile_id uuid references public.profiles(id) on delete cascade,
  organization_id uuid references public.organizations(id) on delete cascade,
  usage_date date not null,
  account_id uuid generated always as (coalesce(profile_id, organization_id)) stored,
  input_tokens bigint not null default 0,
  output_tokens bigint not null default 0,
  cached_tokens bigint not null default 0,
  billable_tokens bigint not null default 0,
  cost_cents numeric(12,4) not null default 0,
  action_count int not null default 0,
  security_review_count int not null default 0,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (account_kind, account_id, usage_date)
);

-- -----------------------------------------------------------------------------
-- Webhooks and audit logs
-- -----------------------------------------------------------------------------

create table if not exists public.webhook_events (
  id uuid primary key default gen_random_uuid(),
  provider text not null,
  event_id text,
  event_type text not null,
  processed_at timestamptz,
  status text not null default 'received',
  payload jsonb not null,
  error_message text,
  created_at timestamptz not null default now(),
  unique (provider, event_id)
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_profile_id uuid references public.profiles(id) on delete set null,
  organization_id uuid references public.organizations(id) on delete set null,
  action text not null,
  target_table text,
  target_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- Functions
-- -----------------------------------------------------------------------------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url, last_login_at)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name'),
    new.raw_user_meta_data->>'avatar_url',
    now()
  )
  on conflict (id) do update set
    email = excluded.email,
    full_name = coalesce(excluded.full_name, public.profiles.full_name),
    avatar_url = coalesce(excluded.avatar_url, public.profiles.avatar_url),
    last_login_at = now(),
    updated_at = now();

  insert into public.individual_accounts (profile_id, billing_email, display_name)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name')
  )
  on conflict (profile_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

create or replace function public.is_org_member(org_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.organization_members m
    where m.organization_id = org_id
      and m.profile_id = auth.uid()
      and m.is_active = true
  );
$$;

create or replace function public.is_org_admin(org_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.organization_members m
    where m.organization_id = org_id
      and m.profile_id = auth.uid()
      and m.is_active = true
      and m.role in ('owner', 'admin', 'billing')
  ) or exists (
    select 1 from public.organizations o
    where o.id = org_id
      and o.admin_profile_id = auth.uid()
  );
$$;

create or replace function public.apply_usage_event_to_balances()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.billable_tokens > 0 then
    if new.account_kind = 'individual' then
      update public.individual_accounts
      set used_tokens = used_tokens + new.billable_tokens,
          updated_at = now()
      where profile_id = new.profile_id;
    else
      update public.organizations
      set used_tokens = used_tokens + new.billable_tokens,
          updated_at = now()
      where id = new.organization_id;
    end if;

    insert into public.token_ledger (
      account_kind, profile_id, organization_id, subscription_id,
      billing_period_id, usage_event_id, reason, tokens_delta, description
    ) values (
      new.account_kind, new.profile_id, new.organization_id, new.subscription_id,
      new.billing_period_id, new.id, 'usage', -new.billable_tokens, 'Nap CLI usage'
    );
  end if;

  insert into public.usage_rollups_daily (
    account_kind, profile_id, organization_id, usage_date,
    input_tokens, output_tokens, cached_tokens, billable_tokens,
    cost_cents, action_count, security_review_count
  ) values (
    new.account_kind, new.profile_id, new.organization_id, new.created_at::date,
    new.input_tokens, new.output_tokens, new.cached_tokens, new.billable_tokens,
    new.cost_cents, 1, case when new.security_review then 1 else 0 end
  )
  on conflict (account_kind, account_id, usage_date) do update set
    input_tokens = usage_rollups_daily.input_tokens + excluded.input_tokens,
    output_tokens = usage_rollups_daily.output_tokens + excluded.output_tokens,
    cached_tokens = usage_rollups_daily.cached_tokens + excluded.cached_tokens,
    billable_tokens = usage_rollups_daily.billable_tokens + excluded.billable_tokens,
    cost_cents = usage_rollups_daily.cost_cents + excluded.cost_cents,
    action_count = usage_rollups_daily.action_count + 1,
    security_review_count = usage_rollups_daily.security_review_count + excluded.security_review_count,
    updated_at = now();

  return new;
end;
$$;

drop trigger if exists on_usage_event_insert on public.usage_events;
create trigger on_usage_event_insert
  after insert on public.usage_events
  for each row execute procedure public.apply_usage_event_to_balances();

-- -----------------------------------------------------------------------------
-- Indexes
-- -----------------------------------------------------------------------------

create index if not exists profiles_email_idx on public.profiles (email);
create index if not exists organizations_admin_idx on public.organizations (admin_profile_id);
create index if not exists organization_members_profile_idx on public.organization_members (profile_id);
create index if not exists subscriptions_profile_idx on public.subscriptions (profile_id);
create index if not exists subscriptions_org_idx on public.subscriptions (organization_id);
create index if not exists payments_profile_idx on public.payments (profile_id);
create index if not exists payments_org_idx on public.payments (organization_id);
create index if not exists payments_razorpay_order_idx on public.payments (razorpay_order_id);
create index if not exists cli_oauth_codes_profile_created_idx on public.cli_oauth_codes (profile_id, created_at desc);
create index if not exists cli_oauth_codes_expires_idx on public.cli_oauth_codes (expires_at);
create index if not exists cli_sessions_refresh_expires_idx on public.cli_sessions (refresh_token_expires_at);
create index if not exists usage_events_profile_created_idx on public.usage_events (profile_id, created_at desc);
create index if not exists usage_events_org_created_idx on public.usage_events (organization_id, created_at desc);
create index if not exists agent_runs_profile_created_idx on public.agent_runs (profile_id, created_at desc);
create index if not exists agent_runs_org_created_idx on public.agent_runs (organization_id, created_at desc);
create index if not exists token_ledger_profile_created_idx on public.token_ledger (profile_id, created_at desc);
create index if not exists token_ledger_org_created_idx on public.token_ledger (organization_id, created_at desc);

-- updated_at triggers

do $$ declare
  tbl text;
begin
  foreach tbl in array array[
    'profiles', 'individual_accounts', 'organizations', 'organization_members',
    'plans', 'subscriptions', 'billing_periods', 'payments', 'projects',
    'cli_devices', 'cli_sessions', 'agent_runs', 'usage_rollups_daily'
  ] loop
    execute format('drop trigger if exists set_%I_updated_at on public.%I', tbl, tbl);
    execute format('create trigger set_%I_updated_at before update on public.%I for each row execute procedure public.set_updated_at()', tbl, tbl);
  end loop;
end $$;

-- -----------------------------------------------------------------------------
-- Seed plans
-- -----------------------------------------------------------------------------

insert into public.plans (slug, name, account_kind, price_cents, currency, interval, included_tokens, monthly_action_limit, seat_based, metadata)
values
  ('hobby', 'Testing', 'individual', 0, 'USD', 'month', 100000, 1000, false, '{"description":"Testing and personal exploration"}'::jsonb),
  ('pro', 'Pro', 'individual', 25000, 'USD', 'month', 2000000, 10000, false, '{"razorpay_display":"$250/month"}'::jsonb),
  ('ultra', 'Ultra', 'individual', 50000, 'USD', 'month', 10000000, 100000, false, '{"razorpay_display":"$500/month"}'::jsonb),
  ('enterprise', 'Enterprise', 'organization', 0, 'USD', 'month', 0, null, true, '{"custom_pricing":true}'::jsonb)
on conflict (slug) do update set
  name = excluded.name,
  account_kind = excluded.account_kind,
  price_cents = excluded.price_cents,
  included_tokens = excluded.included_tokens,
  monthly_action_limit = excluded.monthly_action_limit,
  seat_based = excluded.seat_based,
  metadata = excluded.metadata,
  updated_at = now();

-- -----------------------------------------------------------------------------
-- RLS
-- -----------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.individual_accounts enable row level security;
alter table public.organizations enable row level security;
alter table public.organization_members enable row level security;
alter table public.plans enable row level security;
alter table public.subscriptions enable row level security;
alter table public.billing_periods enable row level security;
alter table public.payments enable row level security;
alter table public.token_ledger enable row level security;
alter table public.projects enable row level security;
alter table public.cli_devices enable row level security;
alter table public.cli_sessions enable row level security;
alter table public.cli_oauth_codes enable row level security;
alter table public.usage_events enable row level security;
alter table public.agent_runs enable row level security;
alter table public.usage_rollups_daily enable row level security;
alter table public.webhook_events enable row level security;
alter table public.audit_logs enable row level security;

-- Profiles and individual accounts
create policy "profiles_select_own" on public.profiles for select using (id = auth.uid());
create policy "profiles_update_own" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());

create policy "individual_accounts_select_own" on public.individual_accounts for select using (profile_id = auth.uid());
create policy "individual_accounts_update_own" on public.individual_accounts for update using (profile_id = auth.uid()) with check (profile_id = auth.uid());

-- Plans are public read-only
create policy "plans_public_read" on public.plans for select using (active = true);

-- Organizations and members
create policy "organizations_select_member" on public.organizations for select using (public.is_org_member(id) or admin_profile_id = auth.uid());
create policy "organizations_insert_auth" on public.organizations for insert with check (admin_profile_id = auth.uid());
create policy "organizations_update_admin" on public.organizations for update using (public.is_org_admin(id)) with check (public.is_org_admin(id));

create policy "organization_members_select_member" on public.organization_members for select using (public.is_org_member(organization_id));
create policy "organization_members_insert_admin" on public.organization_members for insert with check (public.is_org_admin(organization_id));
create policy "organization_members_update_admin" on public.organization_members for update using (public.is_org_admin(organization_id)) with check (public.is_org_admin(organization_id));

-- Billing and usage visibility
create policy "subscriptions_select_owner" on public.subscriptions for select using (
  profile_id = auth.uid() or (organization_id is not null and public.is_org_member(organization_id))
);

create policy "billing_periods_select_owner" on public.billing_periods for select using (
  profile_id = auth.uid() or (organization_id is not null and public.is_org_member(organization_id))
);

create policy "payments_select_owner" on public.payments for select using (
  profile_id = auth.uid() or (organization_id is not null and public.is_org_admin(organization_id))
);

create policy "token_ledger_select_owner" on public.token_ledger for select using (
  profile_id = auth.uid() or (organization_id is not null and public.is_org_member(organization_id))
);

create policy "projects_select_owner" on public.projects for select using (
  profile_id = auth.uid() or (organization_id is not null and public.is_org_member(organization_id))
);
create policy "projects_insert_owner" on public.projects for insert with check (
  profile_id = auth.uid() or (organization_id is not null and public.is_org_member(organization_id))
);
create policy "projects_update_owner" on public.projects for update using (
  profile_id = auth.uid() or (organization_id is not null and public.is_org_member(organization_id))
) with check (
  profile_id = auth.uid() or (organization_id is not null and public.is_org_member(organization_id))
);

create policy "cli_devices_select_own" on public.cli_devices for select using (profile_id = auth.uid());
create policy "cli_devices_insert_own" on public.cli_devices for insert with check (profile_id = auth.uid());
create policy "cli_devices_update_own" on public.cli_devices for update using (profile_id = auth.uid()) with check (profile_id = auth.uid());

create policy "cli_sessions_select_own" on public.cli_sessions for select using (
  profile_id = auth.uid() or (organization_id is not null and public.is_org_member(organization_id))
);
create policy "cli_sessions_insert_own" on public.cli_sessions for insert with check (
  profile_id = auth.uid() or (organization_id is not null and public.is_org_member(organization_id))
);
create policy "cli_sessions_update_own" on public.cli_sessions for update using (
  profile_id = auth.uid() or (organization_id is not null and public.is_org_member(organization_id))
) with check (
  profile_id = auth.uid() or (organization_id is not null and public.is_org_member(organization_id))
);

create policy "usage_events_select_owner" on public.usage_events for select using (
  profile_id = auth.uid() or (organization_id is not null and public.is_org_member(organization_id))
);
create policy "usage_events_insert_owner" on public.usage_events for insert with check (
  profile_id = auth.uid() or (organization_id is not null and public.is_org_member(organization_id))
);

create policy "agent_runs_select_owner" on public.agent_runs for select using (
  profile_id = auth.uid() or (organization_id is not null and public.is_org_member(organization_id))
);
create policy "agent_runs_insert_owner" on public.agent_runs for insert with check (
  profile_id = auth.uid() or (organization_id is not null and public.is_org_member(organization_id))
);
create policy "agent_runs_update_owner" on public.agent_runs for update using (
  profile_id = auth.uid() or (organization_id is not null and public.is_org_member(organization_id))
) with check (
  profile_id = auth.uid() or (organization_id is not null and public.is_org_member(organization_id))
);

create policy "usage_rollups_select_owner" on public.usage_rollups_daily for select using (
  profile_id = auth.uid() or (organization_id is not null and public.is_org_member(organization_id))
);

create policy "audit_logs_select_org_admin" on public.audit_logs for select using (
  actor_profile_id = auth.uid() or (organization_id is not null and public.is_org_admin(organization_id))
);

-- webhook_events intentionally has no client policies. Service role only.

-- -----------------------------------------------------------------------------
-- Current individual plan pricing
-- -----------------------------------------------------------------------------

update public.plans
set name = 'Pro',
    price_cents = 25000,
    included_tokens = 2000000,
    monthly_action_limit = 10000,
    metadata = coalesce(metadata, '{}'::jsonb) || '{"razorpay_display":"$250/month"}'::jsonb,
    updated_at = now()
where slug = 'pro';

update public.plans
set price_cents = 50000,
    included_tokens = 10000000,
    monthly_action_limit = 100000,
    metadata = coalesce(metadata, '{}'::jsonb) || '{"razorpay_display":"$500/month"}'::jsonb,
    updated_at = now()
where slug = 'ultra';

-- -----------------------------------------------------------------------------
-- Profile display names and provider metadata sync
-- -----------------------------------------------------------------------------

-- Normalize OAuth display names from providers such as GitHub, Google, and Microsoft.
-- GitHub commonly sends user_name or preferred_username instead of full_name.

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  display_name text;
  avatar text;
begin
  display_name := coalesce(
    nullif(new.raw_user_meta_data->>'full_name', ''),
    nullif(new.raw_user_meta_data->>'name', ''),
    nullif(new.raw_user_meta_data->>'display_name', ''),
    nullif(new.raw_user_meta_data->>'user_name', ''),
    nullif(new.raw_user_meta_data->>'preferred_username', ''),
    nullif(new.raw_user_meta_data->>'nickname', ''),
    nullif(new.raw_user_meta_data->>'login', ''),
    nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
    'Nap user'
  );

  avatar := coalesce(
    nullif(new.raw_user_meta_data->>'avatar_url', ''),
    nullif(new.raw_user_meta_data->>'picture', ''),
    nullif(new.raw_user_meta_data->>'avatar', ''),
    nullif(new.raw_user_meta_data->>'image_url', '')
  );

  insert into public.profiles (id, email, full_name, avatar_url, last_login_at)
  values (
    new.id,
    coalesce(new.email, ''),
    display_name,
    avatar,
    now()
  )
  on conflict (id) do update set
    email = excluded.email,
    full_name = coalesce(excluded.full_name, public.profiles.full_name),
    avatar_url = coalesce(excluded.avatar_url, public.profiles.avatar_url),
    last_login_at = now(),
    updated_at = now();

  insert into public.individual_accounts (profile_id, billing_email, display_name)
  values (
    new.id,
    coalesce(new.email, ''),
    display_name
  )
  on conflict (profile_id) do update set
    billing_email = coalesce(excluded.billing_email, public.individual_accounts.billing_email),
    display_name = coalesce(excluded.display_name, public.individual_accounts.display_name),
    updated_at = now();

  return new;
end;
$$;

with normalized_users as (
  select
    u.id,
    coalesce(u.email, '') as email,
    coalesce(
      nullif(u.raw_user_meta_data->>'full_name', ''),
      nullif(u.raw_user_meta_data->>'name', ''),
      nullif(u.raw_user_meta_data->>'display_name', ''),
      nullif(u.raw_user_meta_data->>'user_name', ''),
      nullif(u.raw_user_meta_data->>'preferred_username', ''),
      nullif(u.raw_user_meta_data->>'nickname', ''),
      nullif(u.raw_user_meta_data->>'login', ''),
      nullif(split_part(coalesce(u.email, ''), '@', 1), ''),
      'Nap user'
    ) as display_name,
    coalesce(
      nullif(u.raw_user_meta_data->>'avatar_url', ''),
      nullif(u.raw_user_meta_data->>'picture', ''),
      nullif(u.raw_user_meta_data->>'avatar', ''),
      nullif(u.raw_user_meta_data->>'image_url', '')
    ) as avatar_url
  from auth.users u
)
insert into public.profiles (id, email, full_name, avatar_url, last_login_at)
select id, email, display_name, avatar_url, now()
from normalized_users
on conflict (id) do update set
  email = excluded.email,
  full_name = coalesce(excluded.full_name, public.profiles.full_name),
  avatar_url = coalesce(excluded.avatar_url, public.profiles.avatar_url),
  last_login_at = now(),
  updated_at = now();

with normalized_users as (
  select
    u.id,
    coalesce(u.email, '') as email,
    coalesce(
      nullif(u.raw_user_meta_data->>'full_name', ''),
      nullif(u.raw_user_meta_data->>'name', ''),
      nullif(u.raw_user_meta_data->>'display_name', ''),
      nullif(u.raw_user_meta_data->>'user_name', ''),
      nullif(u.raw_user_meta_data->>'preferred_username', ''),
      nullif(u.raw_user_meta_data->>'nickname', ''),
      nullif(u.raw_user_meta_data->>'login', ''),
      nullif(split_part(coalesce(u.email, ''), '@', 1), ''),
      'Nap user'
    ) as display_name
  from auth.users u
)
insert into public.individual_accounts (profile_id, billing_email, display_name)
select id, email, display_name
from normalized_users
on conflict (profile_id) do update set
  billing_email = coalesce(excluded.billing_email, public.individual_accounts.billing_email),
  display_name = coalesce(excluded.display_name, public.individual_accounts.display_name),
  updated_at = now();

-- -----------------------------------------------------------------------------
-- Organisation invitation flow
-- -----------------------------------------------------------------------------

-- Organisation workspace polish: logos, invite acceptance, and viewer roles.

alter type public.org_role add value if not exists 'viewer';

alter table public.organizations
  add column if not exists logo_url text;

create table if not exists public.organization_invitations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  email text not null,
  profile_id uuid references public.profiles(id) on delete cascade,
  invited_by uuid references public.profiles(id) on delete set null,
  role public.org_role not null default 'member',
  status text not null default 'pending' check (status in ('pending', 'accepted', 'revoked', 'expired')),
  token text not null unique default replace(gen_random_uuid()::text, '-', ''),
  expires_at timestamptz not null default (now() + interval '14 days'),
  accepted_at timestamptz,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists organization_invitations_pending_email_idx
  on public.organization_invitations (organization_id, lower(email))
  where status = 'pending';

create index if not exists organization_invitations_profile_idx on public.organization_invitations (profile_id);
create index if not exists organization_invitations_email_idx on public.organization_invitations (lower(email));
create index if not exists organization_invitations_org_idx on public.organization_invitations (organization_id);

alter table public.organization_invitations enable row level security;

drop policy if exists "organization_invitations_select_related" on public.organization_invitations;
create policy "organization_invitations_select_related" on public.organization_invitations
for select using (
  public.is_org_admin(organization_id)
  or lower(email) = lower(coalesce(auth.jwt()->>'email', ''))
  or profile_id = auth.uid()
);

drop policy if exists "organization_invitations_insert_admin" on public.organization_invitations;
create policy "organization_invitations_insert_admin" on public.organization_invitations
for insert with check (public.is_org_admin(organization_id));

drop policy if exists "organization_invitations_update_related" on public.organization_invitations;
create policy "organization_invitations_update_related" on public.organization_invitations
for update using (
  public.is_org_admin(organization_id)
  or lower(email) = lower(coalesce(auth.jwt()->>'email', ''))
  or profile_id = auth.uid()
) with check (
  public.is_org_admin(organization_id)
  or lower(email) = lower(coalesce(auth.jwt()->>'email', ''))
  or profile_id = auth.uid()
);

-- -----------------------------------------------------------------------------
-- Canonical same-email profile unification
-- -----------------------------------------------------------------------------

-- Canonical Nap profiles by email.
-- Supabase Auth may create one auth user per OAuth provider. The app should still
-- treat verified same-email identities as one Nap account for profiles, billing,
-- organisations, tokens, usage, CLI devices, and payments.

alter table public.profiles
  add column if not exists canonical_profile_id uuid references public.profiles(id) on delete set null;

create index if not exists profiles_canonical_profile_idx on public.profiles (canonical_profile_id);
create index if not exists profiles_lower_email_idx on public.profiles (lower(email));

create or replace function public.role_rank(role_value public.org_role)
returns int
language sql
immutable
as $$
  select case role_value::text
    when 'owner' then 5
    when 'admin' then 4
    when 'billing' then 3
    when 'member' then 2
    when 'viewer' then 1
    else 0
  end;
$$;

create or replace function public.best_org_role(left_role public.org_role, right_role public.org_role)
returns public.org_role
language sql
immutable
as $$
  select case when public.role_rank(left_role) >= public.role_rank(right_role) then left_role else right_role end;
$$;

create or replace function public.current_profile_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select p.canonical_profile_id from public.profiles p where p.id = auth.uid()),
    auth.uid()
  );
$$;

create or replace function public.merge_profile_app_data(source_profile_id uuid, target_profile_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  target_account_id uuid;
  source_account_id uuid;
  membership_record record;
  target_membership record;
  source_device record;
begin
  if source_profile_id is null or target_profile_id is null or source_profile_id = target_profile_id then
    return;
  end if;

  select id into target_account_id from public.individual_accounts where profile_id = target_profile_id;
  select id into source_account_id from public.individual_accounts where profile_id = source_profile_id;

  if target_account_id is null and source_account_id is not null then
    update public.individual_accounts set profile_id = target_profile_id, updated_at = now() where id = source_account_id;
    target_account_id := source_account_id;
  elsif target_account_id is not null and source_account_id is not null then
    update public.individual_accounts target
    set
      display_name = coalesce(target.display_name, source.display_name),
      billing_email = coalesce(target.billing_email, source.billing_email),
      plan_slug = case when target.plan_slug = 'hobby' then source.plan_slug else target.plan_slug end,
      subscription_status = case
        when target.subscription_status = 'active' then target.subscription_status
        when source.subscription_status = 'active' then source.subscription_status
        when target.subscription_status = 'trialing' then target.subscription_status
        when source.subscription_status = 'trialing' then source.subscription_status
        else target.subscription_status
      end,
      current_period_start = coalesce(target.current_period_start, source.current_period_start),
      current_period_end = greatest(target.current_period_end, source.current_period_end),
      next_billing_at = greatest(target.next_billing_at, source.next_billing_at),
      included_tokens = target.included_tokens + source.included_tokens,
      purchased_tokens = target.purchased_tokens + source.purchased_tokens,
      used_tokens = target.used_tokens + source.used_tokens,
      monthly_action_limit = greatest(target.monthly_action_limit, source.monthly_action_limit),
      metadata = coalesce(target.metadata, '{}'::jsonb) || coalesce(source.metadata, '{}'::jsonb),
      updated_at = now()
    from public.individual_accounts source
    where target.id = target_account_id and source.id = source_account_id;

    update public.organization_members set individual_account_id = target_account_id where individual_account_id = source_account_id;
    delete from public.individual_accounts where id = source_account_id;
  end if;

  update public.organizations set admin_profile_id = target_profile_id, updated_at = now() where admin_profile_id = source_profile_id;
  update public.organization_members set invited_by = target_profile_id, updated_at = now() where invited_by = source_profile_id;
  update public.organization_invitations set invited_by = target_profile_id, updated_at = now() where invited_by = source_profile_id;
  update public.organization_invitations set profile_id = target_profile_id, updated_at = now() where profile_id = source_profile_id;
  update public.audit_logs set actor_profile_id = target_profile_id where actor_profile_id = source_profile_id;

  for membership_record in
    select * from public.organization_members where profile_id = source_profile_id
  loop
    select * into target_membership
    from public.organization_members
    where organization_id = membership_record.organization_id
      and profile_id = target_profile_id;

    if found then
      update public.organization_members
      set
        role = public.best_org_role(target_membership.role, membership_record.role),
        is_active = target_membership.is_active or membership_record.is_active,
        joined_at = coalesce(least(target_membership.joined_at, membership_record.joined_at), target_membership.joined_at, membership_record.joined_at),
        invited_at = coalesce(least(target_membership.invited_at, membership_record.invited_at), target_membership.invited_at, membership_record.invited_at),
        individual_account_id = coalesce(target_membership.individual_account_id, target_account_id),
        metadata = coalesce(target_membership.metadata, '{}'::jsonb) || coalesce(membership_record.metadata, '{}'::jsonb),
        updated_at = now()
      where id = target_membership.id;

      delete from public.organization_members where id = membership_record.id;
    else
      update public.organization_members
      set profile_id = target_profile_id,
          individual_account_id = coalesce(individual_account_id, target_account_id),
          updated_at = now()
      where id = membership_record.id;
    end if;
  end loop;

  update public.subscriptions set profile_id = target_profile_id, updated_at = now() where profile_id = source_profile_id;
  update public.billing_periods set profile_id = target_profile_id, updated_at = now() where profile_id = source_profile_id;
  update public.payments set profile_id = target_profile_id, updated_at = now() where profile_id = source_profile_id;
  update public.token_ledger set profile_id = target_profile_id where profile_id = source_profile_id;
  update public.projects set profile_id = target_profile_id, updated_at = now() where profile_id = source_profile_id;
  update public.cli_sessions set profile_id = target_profile_id where profile_id = source_profile_id;
  update public.usage_events set profile_id = target_profile_id where profile_id = source_profile_id;
  update public.agent_runs set profile_id = target_profile_id, updated_at = now() where profile_id = source_profile_id;

  for source_device in
    select * from public.cli_devices where profile_id = source_profile_id
  loop
    if exists (
      select 1 from public.cli_devices
      where profile_id = target_profile_id
        and machine_fingerprint_hash = source_device.machine_fingerprint_hash
    ) then
      delete from public.cli_devices where id = source_device.id;
    else
      update public.cli_devices set profile_id = target_profile_id, updated_at = now() where id = source_device.id;
    end if;
  end loop;

  update public.usage_rollups_daily target
  set
    input_tokens = target.input_tokens + source.input_tokens,
    output_tokens = target.output_tokens + source.output_tokens,
    cached_tokens = target.cached_tokens + source.cached_tokens,
    billable_tokens = target.billable_tokens + source.billable_tokens,
    cost_cents = target.cost_cents + source.cost_cents,
    action_count = target.action_count + source.action_count,
    security_review_count = target.security_review_count + source.security_review_count,
    metadata = coalesce(target.metadata, '{}'::jsonb) || coalesce(source.metadata, '{}'::jsonb),
    updated_at = now()
  from public.usage_rollups_daily source
  where source.profile_id = source_profile_id
    and source.account_kind = 'individual'
    and target.profile_id = target_profile_id
    and target.account_kind = 'individual'
    and target.usage_date = source.usage_date;

  delete from public.usage_rollups_daily source
  where source.profile_id = source_profile_id
    and source.account_kind = 'individual'
    and exists (
      select 1 from public.usage_rollups_daily target
      where target.profile_id = target_profile_id
        and target.account_kind = 'individual'
        and target.usage_date = source.usage_date
    );

  update public.usage_rollups_daily set profile_id = target_profile_id, updated_at = now() where profile_id = source_profile_id;

  update public.profiles target
  set
    email = coalesce(nullif(target.email, ''), source.email),
    full_name = coalesce(target.full_name, source.full_name),
    avatar_url = coalesce(target.avatar_url, source.avatar_url),
    default_account_kind = coalesce(target.default_account_kind, source.default_account_kind),
    default_organization_id = coalesce(target.default_organization_id, source.default_organization_id),
    timezone = coalesce(target.timezone, source.timezone),
    country = coalesce(target.country, source.country),
    metadata = coalesce(target.metadata, '{}'::jsonb) || coalesce(source.metadata, '{}'::jsonb),
    last_login_at = greatest(target.last_login_at, source.last_login_at),
    updated_at = now()
  from public.profiles source
  where target.id = target_profile_id and source.id = source_profile_id;

  update public.profiles set canonical_profile_id = target_profile_id, updated_at = now() where id = source_profile_id;
end;
$$;

create or replace function public.merge_profiles_for_email(login_profile_id uuid, raw_email text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  normalized_email text;
  canonical_id uuid;
  source_record record;
begin
  normalized_email := lower(trim(coalesce(raw_email, '')));

  if login_profile_id is null then
    return null;
  end if;

  if normalized_email = '' then
    update public.profiles
    set canonical_profile_id = login_profile_id,
        updated_at = now()
    where id = login_profile_id and canonical_profile_id is null;
    return login_profile_id;
  end if;

  select p.id into canonical_id
  from public.profiles p
  where lower(p.email) = normalized_email
  order by
    case when p.canonical_profile_id = p.id then 0 else 1 end,
    p.created_at asc,
    p.id asc
  limit 1;

  canonical_id := coalesce(canonical_id, login_profile_id);

  update public.profiles
  set canonical_profile_id = canonical_id,
      email = normalized_email,
      updated_at = now()
  where lower(email) = normalized_email;

  update public.profiles
  set canonical_profile_id = canonical_id,
      email = normalized_email,
      updated_at = now()
  where id = login_profile_id;

  for source_record in
    select id from public.profiles
    where lower(email) = normalized_email
      and id <> canonical_id
  loop
    perform public.merge_profile_app_data(source_record.id, canonical_id);
  end loop;

  return canonical_id;
end;
$$;

with canonical as (
  select
    p.id,
    first_value(p.id) over (partition by lower(p.email) order by p.created_at asc, p.id asc) as canonical_id
  from public.profiles p
  where coalesce(trim(p.email), '') <> ''
)
update public.profiles p
set canonical_profile_id = canonical.canonical_id,
    updated_at = now()
from canonical
where p.id = canonical.id;

update public.profiles
set canonical_profile_id = id,
    updated_at = now()
where canonical_profile_id is null;

do $$
declare
  duplicate_record record;
begin
  for duplicate_record in
    select id, canonical_profile_id
    from public.profiles
    where canonical_profile_id is not null
      and id <> canonical_profile_id
  loop
    perform public.merge_profile_app_data(duplicate_record.id, duplicate_record.canonical_profile_id);
  end loop;
end $$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  display_name text;
  avatar text;
  canonical_id uuid;
begin
  display_name := coalesce(
    nullif(new.raw_user_meta_data->>'full_name', ''),
    nullif(new.raw_user_meta_data->>'name', ''),
    nullif(new.raw_user_meta_data->>'display_name', ''),
    nullif(new.raw_user_meta_data->>'user_name', ''),
    nullif(new.raw_user_meta_data->>'preferred_username', ''),
    nullif(new.raw_user_meta_data->>'nickname', ''),
    nullif(new.raw_user_meta_data->>'login', ''),
    nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
    'Nap user'
  );

  avatar := coalesce(
    nullif(new.raw_user_meta_data->>'avatar_url', ''),
    nullif(new.raw_user_meta_data->>'picture', ''),
    nullif(new.raw_user_meta_data->>'avatar', ''),
    nullif(new.raw_user_meta_data->>'image_url', '')
  );

  select p.id into canonical_id
  from public.profiles p
  where lower(p.email) = lower(coalesce(new.email, ''))
  order by case when p.canonical_profile_id = p.id then 0 else 1 end, p.created_at asc, p.id asc
  limit 1;

  canonical_id := coalesce(canonical_id, new.id);

  insert into public.profiles (id, email, full_name, avatar_url, canonical_profile_id, last_login_at)
  values (new.id, lower(coalesce(new.email, '')), display_name, avatar, canonical_id, now())
  on conflict (id) do update set
    email = excluded.email,
    full_name = coalesce(excluded.full_name, public.profiles.full_name),
    avatar_url = coalesce(excluded.avatar_url, public.profiles.avatar_url),
    canonical_profile_id = coalesce(public.profiles.canonical_profile_id, excluded.canonical_profile_id),
    last_login_at = now(),
    updated_at = now();

  perform public.merge_profiles_for_email(new.id, new.email);

  insert into public.individual_accounts (profile_id, billing_email, display_name)
  values (canonical_id, lower(coalesce(new.email, '')), display_name)
  on conflict (profile_id) do update set
    billing_email = coalesce(excluded.billing_email, public.individual_accounts.billing_email),
    display_name = coalesce(excluded.display_name, public.individual_accounts.display_name),
    updated_at = now();

  return new;
end;
$$;

create or replace function public.is_org_member(org_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.organization_members m
    where m.organization_id = org_id
      and m.profile_id = public.current_profile_id()
      and m.is_active = true
  );
$$;

create or replace function public.is_org_admin(org_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.organization_members m
    where m.organization_id = org_id
      and m.profile_id = public.current_profile_id()
      and m.is_active = true
      and m.role in ('owner', 'admin', 'billing')
  ) or exists (
    select 1 from public.organizations o
    where o.id = org_id
      and o.admin_profile_id = public.current_profile_id()
  );
$$;

-- RLS policies now use the canonical Nap profile instead of raw auth.uid().
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles for select using (id = auth.uid() or id = public.current_profile_id());

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles for update using (id = auth.uid() or id = public.current_profile_id()) with check (id = auth.uid() or id = public.current_profile_id());

drop policy if exists "individual_accounts_select_own" on public.individual_accounts;
create policy "individual_accounts_select_own" on public.individual_accounts for select using (profile_id = public.current_profile_id());

drop policy if exists "individual_accounts_update_own" on public.individual_accounts;
create policy "individual_accounts_update_own" on public.individual_accounts for update using (profile_id = public.current_profile_id()) with check (profile_id = public.current_profile_id());

drop policy if exists "organizations_select_member" on public.organizations;
create policy "organizations_select_member" on public.organizations for select using (public.is_org_member(id) or admin_profile_id = public.current_profile_id());

drop policy if exists "organizations_insert_auth" on public.organizations;
create policy "organizations_insert_auth" on public.organizations for insert with check (admin_profile_id = public.current_profile_id());

drop policy if exists "subscriptions_select_owner" on public.subscriptions;
create policy "subscriptions_select_owner" on public.subscriptions for select using (
  profile_id = public.current_profile_id() or (organization_id is not null and public.is_org_member(organization_id))
);

drop policy if exists "billing_periods_select_owner" on public.billing_periods;
create policy "billing_periods_select_owner" on public.billing_periods for select using (
  profile_id = public.current_profile_id() or (organization_id is not null and public.is_org_member(organization_id))
);

drop policy if exists "payments_select_owner" on public.payments;
create policy "payments_select_owner" on public.payments for select using (
  profile_id = public.current_profile_id() or (organization_id is not null and public.is_org_admin(organization_id))
);

drop policy if exists "token_ledger_select_owner" on public.token_ledger;
create policy "token_ledger_select_owner" on public.token_ledger for select using (
  profile_id = public.current_profile_id() or (organization_id is not null and public.is_org_member(organization_id))
);

drop policy if exists "projects_select_owner" on public.projects;
create policy "projects_select_owner" on public.projects for select using (
  profile_id = public.current_profile_id() or (organization_id is not null and public.is_org_member(organization_id))
);

drop policy if exists "projects_insert_owner" on public.projects;
create policy "projects_insert_owner" on public.projects for insert with check (
  profile_id = public.current_profile_id() or (organization_id is not null and public.is_org_member(organization_id))
);

drop policy if exists "projects_update_owner" on public.projects;
create policy "projects_update_owner" on public.projects for update using (
  profile_id = public.current_profile_id() or (organization_id is not null and public.is_org_member(organization_id))
) with check (
  profile_id = public.current_profile_id() or (organization_id is not null and public.is_org_member(organization_id))
);

drop policy if exists "cli_devices_select_own" on public.cli_devices;
create policy "cli_devices_select_own" on public.cli_devices for select using (profile_id = public.current_profile_id());

drop policy if exists "cli_devices_insert_own" on public.cli_devices;
create policy "cli_devices_insert_own" on public.cli_devices for insert with check (profile_id = public.current_profile_id());

drop policy if exists "cli_devices_update_own" on public.cli_devices;
create policy "cli_devices_update_own" on public.cli_devices for update using (profile_id = public.current_profile_id()) with check (profile_id = public.current_profile_id());

drop policy if exists "cli_sessions_select_own" on public.cli_sessions;
create policy "cli_sessions_select_own" on public.cli_sessions for select using (
  profile_id = public.current_profile_id() or (organization_id is not null and public.is_org_member(organization_id))
);

drop policy if exists "cli_sessions_insert_own" on public.cli_sessions;
create policy "cli_sessions_insert_own" on public.cli_sessions for insert with check (
  profile_id = public.current_profile_id() or (organization_id is not null and public.is_org_member(organization_id))
);

drop policy if exists "cli_sessions_update_own" on public.cli_sessions;
create policy "cli_sessions_update_own" on public.cli_sessions for update using (
  profile_id = public.current_profile_id() or (organization_id is not null and public.is_org_member(organization_id))
) with check (
  profile_id = public.current_profile_id() or (organization_id is not null and public.is_org_member(organization_id))
);

drop policy if exists "usage_events_select_owner" on public.usage_events;
create policy "usage_events_select_owner" on public.usage_events for select using (
  profile_id = public.current_profile_id() or (organization_id is not null and public.is_org_member(organization_id))
);

drop policy if exists "usage_events_insert_owner" on public.usage_events;
create policy "usage_events_insert_owner" on public.usage_events for insert with check (
  profile_id = public.current_profile_id() or (organization_id is not null and public.is_org_member(organization_id))
);

drop policy if exists "agent_runs_select_owner" on public.agent_runs;
create policy "agent_runs_select_owner" on public.agent_runs for select using (
  profile_id = public.current_profile_id() or (organization_id is not null and public.is_org_member(organization_id))
);

drop policy if exists "agent_runs_insert_owner" on public.agent_runs;
create policy "agent_runs_insert_owner" on public.agent_runs for insert with check (
  profile_id = public.current_profile_id() or (organization_id is not null and public.is_org_member(organization_id))
);

drop policy if exists "agent_runs_update_owner" on public.agent_runs;
create policy "agent_runs_update_owner" on public.agent_runs for update using (
  profile_id = public.current_profile_id() or (organization_id is not null and public.is_org_member(organization_id))
) with check (
  profile_id = public.current_profile_id() or (organization_id is not null and public.is_org_member(organization_id))
);

drop policy if exists "usage_rollups_select_owner" on public.usage_rollups_daily;
create policy "usage_rollups_select_owner" on public.usage_rollups_daily for select using (
  profile_id = public.current_profile_id() or (organization_id is not null and public.is_org_member(organization_id))
);

drop policy if exists "audit_logs_select_org_admin" on public.audit_logs;
create policy "audit_logs_select_org_admin" on public.audit_logs for select using (
  actor_profile_id = public.current_profile_id() or (organization_id is not null and public.is_org_admin(organization_id))
);

-- Keep invitation visibility aligned with canonical profiles.
drop policy if exists "organization_invitations_select_related" on public.organization_invitations;
create policy "organization_invitations_select_related" on public.organization_invitations
for select using (
  public.is_org_admin(organization_id)
  or lower(email) = lower(coalesce(auth.jwt()->>'email', ''))
  or profile_id = auth.uid()
  or profile_id = public.current_profile_id()
);

drop policy if exists "organization_invitations_update_related" on public.organization_invitations;
create policy "organization_invitations_update_related" on public.organization_invitations
for update using (
  public.is_org_admin(organization_id)
  or lower(email) = lower(coalesce(auth.jwt()->>'email', ''))
  or profile_id = auth.uid()
  or profile_id = public.current_profile_id()
) with check (
  public.is_org_admin(organization_id)
  or lower(email) = lower(coalesce(auth.jwt()->>'email', ''))
  or profile_id = auth.uid()
  or profile_id = public.current_profile_id()
);

-- -----------------------------------------------------------------------------
-- Profile avatar storage
-- -----------------------------------------------------------------------------

-- Public profile avatar uploads for dashboard settings.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'profile-avatars',
  'profile-avatars',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types,
  updated_at = now();

drop policy if exists "profile_avatars_public_read" on storage.objects;
create policy "profile_avatars_public_read" on storage.objects
for select using (bucket_id = 'profile-avatars');

drop policy if exists "profile_avatars_insert_own" on storage.objects;
create policy "profile_avatars_insert_own" on storage.objects
for insert with check (
  bucket_id = 'profile-avatars'
  and (
    auth.uid()::text = (storage.foldername(name))[1]
    or public.current_profile_id()::text = (storage.foldername(name))[1]
  )
);

drop policy if exists "profile_avatars_update_own" on storage.objects;
create policy "profile_avatars_update_own" on storage.objects
for update using (
  bucket_id = 'profile-avatars'
  and (
    auth.uid()::text = (storage.foldername(name))[1]
    or public.current_profile_id()::text = (storage.foldername(name))[1]
  )
) with check (
  bucket_id = 'profile-avatars'
  and (
    auth.uid()::text = (storage.foldername(name))[1]
    or public.current_profile_id()::text = (storage.foldername(name))[1]
  )
);

drop policy if exists "profile_avatars_delete_own" on storage.objects;
create policy "profile_avatars_delete_own" on storage.objects
for delete using (
  bucket_id = 'profile-avatars'
  and (
    auth.uid()::text = (storage.foldername(name))[1]
    or public.current_profile_id()::text = (storage.foldername(name))[1]
  )
);

commit;
