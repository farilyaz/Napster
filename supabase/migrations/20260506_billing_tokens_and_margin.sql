create extension if not exists pgcrypto;

create table if not exists public.billing_model_pricing (
  model_key text primary key,
  vendor_cost_usd_per_100_tokens numeric(12, 6) not null check (vendor_cost_usd_per_100_tokens > 0),
  margin_bps integer not null default 1000 check (margin_bps >= 0 and margin_bps <= 100000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.billing_token_packages (
  code text primary key,
  display_name text not null,
  currency text not null check (char_length(currency) = 3),
  amount_minor integer not null check (amount_minor > 0),
  tokens bigint not null check (tokens > 0),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.billing_user_wallets (
  user_id uuid primary key references auth.users(id) on delete cascade,
  balance_tokens bigint not null default 0 check (balance_tokens >= 0),
  lifetime_credited_tokens bigint not null default 0 check (lifetime_credited_tokens >= 0),
  lifetime_debited_tokens bigint not null default 0 check (lifetime_debited_tokens >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.billing_payment_orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  provider text not null check (provider in ('razorpay', 'stripe')),
  provider_order_id text not null unique,
  provider_payment_id text unique,
  provider_signature text,
  package_code text not null references public.billing_token_packages(code),
  currency text not null check (char_length(currency) = 3),
  amount_minor integer not null check (amount_minor > 0),
  tokens_to_credit bigint not null check (tokens_to_credit > 0),
  status text not null default 'created' check (status in ('created', 'paid', 'failed', 'refunded')),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  paid_at timestamptz
);

create table if not exists public.billing_token_ledger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  payment_order_id uuid references public.billing_payment_orders(id) on delete set null,
  direction text not null check (direction in ('credit', 'debit')),
  reason text not null check (reason in ('payment', 'usage', 'admin_adjustment', 'refund')),
  tokens bigint not null check (tokens > 0),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.billing_token_ledger
  drop constraint if exists billing_token_ledger_payment_unique;

alter table public.billing_token_ledger
  add constraint billing_token_ledger_payment_unique
  unique (payment_order_id, direction, reason);

create index if not exists billing_payment_orders_user_idx on public.billing_payment_orders (user_id);
create index if not exists billing_token_ledger_user_idx on public.billing_token_ledger (user_id, created_at desc);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_billing_model_pricing_updated_at on public.billing_model_pricing;
create trigger trg_billing_model_pricing_updated_at
before update on public.billing_model_pricing
for each row
execute function public.set_updated_at();

drop trigger if exists trg_billing_token_packages_updated_at on public.billing_token_packages;
create trigger trg_billing_token_packages_updated_at
before update on public.billing_token_packages
for each row
execute function public.set_updated_at();

drop trigger if exists trg_billing_user_wallets_updated_at on public.billing_user_wallets;
create trigger trg_billing_user_wallets_updated_at
before update on public.billing_user_wallets
for each row
execute function public.set_updated_at();

drop trigger if exists trg_billing_payment_orders_updated_at on public.billing_payment_orders;
create trigger trg_billing_payment_orders_updated_at
before update on public.billing_payment_orders
for each row
execute function public.set_updated_at();

alter table public.billing_user_wallets enable row level security;
alter table public.billing_payment_orders enable row level security;
alter table public.billing_token_ledger enable row level security;
alter table public.billing_model_pricing enable row level security;
alter table public.billing_token_packages enable row level security;

drop policy if exists "users can read own wallet" on public.billing_user_wallets;
create policy "users can read own wallet"
on public.billing_user_wallets
for select
to authenticated
using (auth.uid() = user_id);

drop policy if exists "users can read own payment orders" on public.billing_payment_orders;
create policy "users can read own payment orders"
on public.billing_payment_orders
for select
to authenticated
using (auth.uid() = user_id);

drop policy if exists "users can read own token ledger" on public.billing_token_ledger;
create policy "users can read own token ledger"
on public.billing_token_ledger
for select
to authenticated
using (auth.uid() = user_id);

drop policy if exists "authenticated can read active packages" on public.billing_token_packages;
create policy "authenticated can read active packages"
on public.billing_token_packages
for select
to authenticated
using (active = true);

drop policy if exists "authenticated can read model pricing" on public.billing_model_pricing;
create policy "authenticated can read model pricing"
on public.billing_model_pricing
for select
to authenticated
using (true);

create or replace function public.sale_price_usd_per_100_tokens(
  p_vendor_cost_usd_per_100_tokens numeric,
  p_margin_bps integer
)
returns numeric
language sql
immutable
as $$
  select round(p_vendor_cost_usd_per_100_tokens * (1 + (p_margin_bps::numeric / 10000)), 6);
$$;

create or replace function public.tokens_for_usd_amount(
  p_usd_amount numeric,
  p_vendor_cost_usd_per_100_tokens numeric,
  p_margin_bps integer
)
returns bigint
language sql
immutable
as $$
  select floor(
    (p_usd_amount / public.sale_price_usd_per_100_tokens(p_vendor_cost_usd_per_100_tokens, p_margin_bps)) * 100
  )::bigint;
$$;

create or replace function public.apply_successful_payment(
  p_provider_order_id text,
  p_provider_payment_id text,
  p_provider_signature text,
  p_user_id uuid
)
returns table(tokens_credited bigint, balance_tokens bigint)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.billing_payment_orders%rowtype;
  v_balance bigint;
begin
  select *
  into v_order
  from public.billing_payment_orders
  where provider_order_id = p_provider_order_id
    and provider = 'razorpay'
  for update;

  if not found then
    raise exception 'payment order not found';
  end if;

  if v_order.user_id <> p_user_id then
    raise exception 'payment order does not belong to this user';
  end if;

  if v_order.status = 'paid' then
    select w.balance_tokens into v_balance
    from public.billing_user_wallets w
    where w.user_id = v_order.user_id;

    return query
    select v_order.tokens_to_credit, coalesce(v_balance, 0);
    return;
  end if;

  update public.billing_payment_orders
  set status = 'paid',
      provider_payment_id = p_provider_payment_id,
      provider_signature = p_provider_signature,
      paid_at = now(),
      updated_at = now()
  where id = v_order.id;

  insert into public.billing_user_wallets (user_id, balance_tokens, lifetime_credited_tokens)
  values (v_order.user_id, v_order.tokens_to_credit, v_order.tokens_to_credit)
  on conflict (user_id) do update
  set balance_tokens = public.billing_user_wallets.balance_tokens + excluded.balance_tokens,
      lifetime_credited_tokens = public.billing_user_wallets.lifetime_credited_tokens + excluded.lifetime_credited_tokens,
      updated_at = now()
  returning balance_tokens into v_balance;

  insert into public.billing_token_ledger (
    user_id,
    payment_order_id,
    direction,
    reason,
    tokens,
    metadata
  )
  values (
    v_order.user_id,
    v_order.id,
    'credit',
    'payment',
    v_order.tokens_to_credit,
    jsonb_build_object(
      'provider', v_order.provider,
      'provider_order_id', v_order.provider_order_id,
      'provider_payment_id', p_provider_payment_id
    )
  )
  on conflict (payment_order_id, direction, reason) do nothing;

  return query
  select v_order.tokens_to_credit, v_balance;
end;
$$;

revoke all on function public.apply_successful_payment(text, text, text, uuid) from public;
grant execute on function public.apply_successful_payment(text, text, text, uuid) to service_role;

insert into public.billing_model_pricing (model_key, vendor_cost_usd_per_100_tokens, margin_bps)
values ('default_llm', 1.000000, 1000)
on conflict (model_key) do nothing;

insert into public.billing_token_packages (code, display_name, currency, amount_minor, tokens, active)
values
  ('starter_30', 'Starter Plan', 'INR', 3000, 300, true),
  ('pro_60', 'Pro Plan', 'INR', 6000, 650, true)
on conflict (code) do nothing;
