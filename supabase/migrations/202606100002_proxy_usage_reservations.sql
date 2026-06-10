-- Reserve hosted usage before provider calls so exhausted grants stop before spend.

alter table public.access_grants
  add column if not exists usage_reserved_cents numeric(14,6) not null default 0 check (usage_reserved_cents >= 0);

create table if not exists public.proxy_usage_reservations (
  id uuid primary key default gen_random_uuid(),
  access_grant_id uuid not null references public.access_grants(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  cli_session_id uuid not null references public.cli_sessions(id) on delete cascade,
  public_model_slug text not null,
  upstream_model text not null,
  estimated_billable_cost_cents numeric(14,6) not null check (estimated_billable_cost_cents >= 0),
  status text not null default 'active' check (status in ('active', 'released', 'finalized', 'expired')),
  idempotency_key text unique,
  expires_at timestamptz not null default now() + interval '15 minutes',
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists proxy_usage_reservations_active_idx
  on public.proxy_usage_reservations (access_grant_id, expires_at)
  where status = 'active';

create or replace function public.authorize_proxy_usage(payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  access_result jsonb;
  target_grant_id uuid;
  target_profile_id uuid := (payload->>'profile_id')::uuid;
  target_cli_session_id uuid := (payload->>'cli_session_id')::uuid;
  reserve_cents numeric(14,6) := greatest(coalesce((payload->>'estimated_billable_cost_cents')::numeric, 0), 0);
  reservation_id uuid;
  existing public.proxy_usage_reservations%rowtype;
  target_grant public.access_grants%rowtype;
  target_key text := nullif(payload->>'idempotency_key', '');
begin
  access_result := public.resolve_proxy_access(target_profile_id, target_cli_session_id);
  if not coalesce((access_result->>'allowed')::boolean, false) then
    return jsonb_build_object(
      'allowed', false,
      'reason', coalesce(access_result->>'reason', 'access_required'),
      'diagnostics', coalesce(access_result->'diagnostics', '{}'::jsonb)
    );
  end if;

  target_grant_id := (access_result->>'accessGrantId')::uuid;

  if target_key is not null then
    select *
      into existing
      from public.proxy_usage_reservations
      where idempotency_key = target_key;

    if existing.id is not null then
      return jsonb_build_object(
        'allowed', existing.status = 'active',
        'reason', case when existing.status = 'active' then null else 'reservation_denied' end,
        'reservation_id', existing.id,
        'access_grant_id', existing.access_grant_id,
        'duplicate', true
      );
    end if;
  end if;

  update public.access_grants
    set usage_reserved_cents = usage_reserved_cents + reserve_cents,
        updated_at = now()
    where id = target_grant_id
      and status = 'active'
      and usage_budget_cents > 0
      and usage_used_cents + usage_reserved_cents + reserve_cents <= usage_budget_cents
    returning * into target_grant;

  if target_grant.id is null then
    return jsonb_build_object(
      'allowed', false,
      'reason', 'quota_exhausted',
      'diagnostics', jsonb_build_object('reservation_ok', false)
    );
  end if;

  insert into public.proxy_usage_reservations (
    access_grant_id,
    profile_id,
    cli_session_id,
    public_model_slug,
    upstream_model,
    estimated_billable_cost_cents,
    idempotency_key,
    metadata
  ) values (
    target_grant.id,
    target_profile_id,
    target_cli_session_id,
    payload->>'public_model_slug',
    payload->>'upstream_model',
    reserve_cents,
    target_key,
    coalesce(payload->'metadata', '{}'::jsonb)
  )
  returning id into reservation_id;

  return jsonb_build_object(
    'allowed', true,
    'reason', null,
    'reservation_id', reservation_id,
    'access_grant_id', target_grant.id,
    'estimated_billable_cost_cents', reserve_cents,
    'remaining_reserved_budget_cents', greatest(target_grant.usage_budget_cents - target_grant.usage_used_cents - target_grant.usage_reserved_cents, 0),
    'duplicate', false
  );
end;
$$;

create or replace function public.release_proxy_usage_reservation(
  target_reservation_id uuid,
  target_status text default 'released'
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  target public.proxy_usage_reservations%rowtype;
begin
  update public.proxy_usage_reservations
    set status = case when target_status in ('released', 'finalized', 'expired') then target_status else 'released' end,
        updated_at = now()
    where id = target_reservation_id
      and status = 'active'
    returning * into target;

  if target.id is null then
    return jsonb_build_object('released', false);
  end if;

  update public.access_grants
    set usage_reserved_cents = greatest(usage_reserved_cents - target.estimated_billable_cost_cents, 0),
        updated_at = now()
    where id = target.access_grant_id;

  return jsonb_build_object(
    'released', true,
    'reservation_id', target.id,
    'status', target.status
  );
end;
$$;

create or replace function public.expire_proxy_usage_reservations()
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  released_count int := 0;
  reservation record;
begin
  for reservation in
    select id from public.proxy_usage_reservations
    where status = 'active'
      and expires_at <= now()
  loop
    perform public.release_proxy_usage_reservation(reservation.id, 'expired');
    released_count := released_count + 1;
  end loop;

  return released_count;
end;
$$;
