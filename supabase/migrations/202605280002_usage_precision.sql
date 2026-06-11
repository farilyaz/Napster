-- Precision fields for hosted proxy metering.
-- Existing token columns remain for compatibility; new fields separate exact
-- provider usage from Nap billable usage and preserve the pricing snapshot.

alter table public.organizations
  add column if not exists usage_budget_cents numeric(14,6) not null default 0,
  add column if not exists usage_used_cents numeric(14,6) not null default 0,
  add column if not exists usage_budget_period_start timestamptz,
  add column if not exists usage_budget_period_end timestamptz;

alter table public.usage_events
  add column if not exists public_model_slug text,
  add column if not exists upstream_model text,
  add column if not exists request_id text,
  add column if not exists idempotency_key text,
  add column if not exists uncached_input_tokens bigint not null default 0,
  add column if not exists cached_input_tokens bigint not null default 0,
  add column if not exists reasoning_output_tokens bigint not null default 0,
  add column if not exists exact_total_tokens bigint not null default 0,
  add column if not exists provider_cost_cents numeric(14,6) not null default 0,
  add column if not exists billable_cost_cents numeric(14,6) not null default 0,
  add column if not exists pricing_id uuid references public.model_pricing(id) on delete set null,
  add column if not exists retail_multiplier numeric(8,4) not null default 1.25;

alter table public.usage_rollups_daily
  add column if not exists uncached_input_tokens bigint not null default 0,
  add column if not exists cached_input_tokens bigint not null default 0,
  add column if not exists reasoning_output_tokens bigint not null default 0,
  add column if not exists exact_total_tokens bigint not null default 0,
  add column if not exists provider_cost_cents numeric(14,6) not null default 0,
  add column if not exists billable_cost_cents numeric(14,6) not null default 0;

create unique index if not exists usage_events_idempotency_key_unique
  on public.usage_events (idempotency_key)
  where idempotency_key is not null;

create index if not exists usage_events_request_id_idx
  on public.usage_events (request_id)
  where request_id is not null;

create index if not exists usage_events_org_member_created_idx
  on public.usage_events (organization_id, organization_member_id, created_at desc);

create index if not exists usage_events_model_created_idx
  on public.usage_events (organization_id, public_model_slug, created_at desc);
