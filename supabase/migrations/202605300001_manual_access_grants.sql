-- Manual hosted access grants for Nap CLI.
--
-- Access to hosted models is granted manually by Nap operators. Grants may be
-- assigned directly to a profile or to an organization with a seat limit and
-- monthly spend budget. Existing subscription/payment tables remain for audit.

create table if not exists public.access_grants (
  id uuid primary key default gen_random_uuid(),
  account_kind public.account_kind not null,
  profile_id uuid references public.profiles(id) on delete cascade,
  organization_id uuid references public.organizations(id) on delete cascade,
  status text not null default 'active' check (status in ('active', 'paused', 'expired', 'revoked')),
  seat_limit int check (seat_limit is null or seat_limit >= 1),
  usage_budget_cents numeric(14,6) not null default 0 check (usage_budget_cents >= 0),
  usage_used_cents numeric(14,6) not null default 0 check (usage_used_cents >= 0),
  period_start timestamptz,
  period_end timestamptz,
  granted_by uuid references public.profiles(id) on delete set null,
  notes text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint access_grants_owner_check check (
    (account_kind = 'individual' and profile_id is not null and organization_id is null and seat_limit is null)
    or
    (account_kind = 'organization' and organization_id is not null)
  )
);

create index if not exists access_grants_profile_active_idx
  on public.access_grants (profile_id, status, period_end)
  where account_kind = 'individual';

create index if not exists access_grants_org_active_idx
  on public.access_grants (organization_id, status, period_end)
  where account_kind = 'organization';

alter table public.usage_events
  add column if not exists access_grant_id uuid references public.access_grants(id) on delete set null;

create index if not exists usage_events_access_grant_idx
  on public.usage_events (access_grant_id, created_at desc);

alter table public.organizations
  add column if not exists seat_limit int check (seat_limit is null or seat_limit >= 1);

comment on table public.access_grants is 'Manual hosted Nap CLI access and spend grants for individual profiles and organizations.';
comment on column public.access_grants.usage_budget_cents is 'Retail Nap spend budget for the current grant period.';
comment on column public.access_grants.usage_used_cents is 'Retail Nap spend consumed in the current grant period.';
