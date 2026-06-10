create table if not exists public.billing_invoices (
  id uuid primary key default gen_random_uuid(),
  account_kind public.account_kind not null,
  profile_id uuid references public.profiles(id) on delete set null,
  organization_id uuid references public.organizations(id) on delete set null,
  access_grant_id uuid references public.access_grants(id) on delete set null,
  invoice_number text unique,
  status text not null default 'issued' check (status in ('draft', 'issued', 'paid', 'void', 'overdue')),
  currency text not null default 'USD',
  amount_cents numeric(14,6) not null default 0 check (amount_cents >= 0),
  seats int check (seats is null or seats >= 0),
  period_start date,
  period_end date,
  issued_at timestamptz not null default now(),
  due_at timestamptz,
  paid_at timestamptz,
  hosted_invoice_url text,
  pdf_url text,
  notes text,
  metadata jsonb not null default '{}'::jsonb,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint billing_invoices_owner_check check (
    (account_kind = 'individual' and profile_id is not null and organization_id is null)
    or
    (account_kind = 'organization' and organization_id is not null)
  )
);

create table if not exists public.manual_payments (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid references public.billing_invoices(id) on delete set null,
  account_kind public.account_kind not null,
  profile_id uuid references public.profiles(id) on delete set null,
  organization_id uuid references public.organizations(id) on delete set null,
  access_grant_id uuid references public.access_grants(id) on delete set null,
  status text not null default 'recorded' check (status in ('recorded', 'settled', 'failed', 'refunded', 'void')),
  currency text not null default 'USD',
  amount_cents numeric(14,6) not null default 0 check (amount_cents >= 0),
  provider text not null default 'manual',
  reference text,
  paid_at timestamptz,
  notes text,
  metadata jsonb not null default '{}'::jsonb,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint manual_payments_owner_check check (
    (account_kind = 'individual' and profile_id is not null and organization_id is null)
    or
    (account_kind = 'organization' and organization_id is not null)
  )
);

create index if not exists billing_invoices_profile_idx
  on public.billing_invoices (profile_id, issued_at desc)
  where profile_id is not null;

create index if not exists billing_invoices_org_idx
  on public.billing_invoices (organization_id, issued_at desc)
  where organization_id is not null;

create index if not exists manual_payments_profile_idx
  on public.manual_payments (profile_id, paid_at desc)
  where profile_id is not null;

create index if not exists manual_payments_org_idx
  on public.manual_payments (organization_id, paid_at desc)
  where organization_id is not null;

alter table public.billing_invoices enable row level security;
alter table public.manual_payments enable row level security;

drop policy if exists billing_invoices_select_owner on public.billing_invoices;
create policy billing_invoices_select_owner on public.billing_invoices
  for select using (
    profile_id = auth.uid()
    or (organization_id is not null and public.is_org_admin(organization_id))
  );

drop policy if exists manual_payments_select_owner on public.manual_payments;
create policy manual_payments_select_owner on public.manual_payments
  for select using (
    profile_id = auth.uid()
    or (organization_id is not null and public.is_org_admin(organization_id))
  );

comment on table public.billing_invoices is 'Manual Nap invoices for individual and organization access grants.';
comment on table public.manual_payments is 'Manual payment records attached to Nap access grants and invoices.';
