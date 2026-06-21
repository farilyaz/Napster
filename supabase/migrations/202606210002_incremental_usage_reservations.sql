-- Grow active reservations in small atomic increments so concurrent requests
-- share one grant without reserving every model's theoretical maximum output.
create or replace function public.extend_proxy_usage_reservation(
  target_reservation_id uuid,
  additional_cents numeric
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  target public.proxy_usage_reservations%rowtype;
  target_grant public.access_grants%rowtype;
  increment_cents numeric(14,6) := greatest(coalesce(additional_cents, 0), 0);
begin
  select * into target
  from public.proxy_usage_reservations
  where id = target_reservation_id and status = 'active'
  for update;

  if target.id is null then
    return jsonb_build_object('allowed', false, 'reason', 'reservation_not_active');
  end if;

  update public.access_grants
  set usage_reserved_cents = usage_reserved_cents + increment_cents,
      updated_at = now()
  where id = target.access_grant_id
    and status = 'active'
    and usage_used_cents + usage_reserved_cents + increment_cents <= usage_budget_cents
  returning * into target_grant;

  if target_grant.id is null then
    return jsonb_build_object('allowed', false, 'reason', 'quota_exhausted');
  end if;

  update public.proxy_usage_reservations
  set estimated_billable_cost_cents = estimated_billable_cost_cents + increment_cents,
      updated_at = now()
  where id = target.id;

  return jsonb_build_object(
    'allowed', true,
    'reservation_id', target.id,
    'reserved_cents', target.estimated_billable_cost_cents + increment_cents,
    'remaining_cents', greatest(target_grant.usage_budget_cents - target_grant.usage_used_cents - target_grant.usage_reserved_cents, 0)
  );
end;
$$;

-- Exact provider usage can arrive only after generation. If a provider cannot
-- be cancelled, settle the real cost even when it crosses the remaining grant,
-- then restore the contractual budget so future authorization fails closed.
create or replace function public.finalize_proxy_usage_overrun(
  target_reservation_id uuid,
  payload jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  target public.proxy_usage_reservations%rowtype;
  target_grant public.access_grants%rowtype;
  original_budget numeric(14,6);
  final_cost numeric(14,6) := greatest(coalesce((payload->>'billable_cost_cents')::numeric, 0), 0);
  enriched_payload jsonb;
  record_result jsonb;
begin
  select * into target
  from public.proxy_usage_reservations
  where id = target_reservation_id
  for update;
  if target.id is null then raise exception 'reservation_not_found' using errcode = 'P0001'; end if;
  if target.status = 'finalized' then
    return jsonb_build_object('reservation_id', target.id, 'status', target.status, 'duplicate', true);
  end if;

  select * into target_grant from public.access_grants where id = target.access_grant_id for update;
  original_budget := target_grant.usage_budget_cents;
  update public.access_grants
  set usage_reserved_cents = greatest(usage_reserved_cents - target.estimated_billable_cost_cents, 0),
      usage_budget_cents = greatest(usage_budget_cents, usage_used_cents + final_cost),
      updated_at = now()
  where id = target_grant.id;

  enriched_payload := coalesce(payload, '{}'::jsonb) || jsonb_build_object(
    'cli_session_id', target.cli_session_id,
    'public_model_slug', coalesce(payload->>'public_model_slug', target.public_model_slug),
    'upstream_model', coalesce(payload->>'upstream_model', target.upstream_model),
    'idempotency_key', coalesce(nullif(payload->>'idempotency_key', ''), target.idempotency_key)
  );
  record_result := public.record_proxy_usage_atomic(enriched_payload);

  update public.access_grants set usage_budget_cents = original_budget, updated_at = now()
  where id = target_grant.id;
  update public.proxy_usage_reservations
  set status = 'finalized', metadata = metadata || jsonb_build_object('finalize_result', record_result, 'overrun', true), updated_at = now()
  where id = target.id;
  return jsonb_build_object('reservation_id', target.id, 'status', 'finalized', 'overrun', true, 'result', record_result);
end;
$$;

revoke all on function public.extend_proxy_usage_reservation(uuid, numeric) from public, anon, authenticated;
revoke all on function public.finalize_proxy_usage_overrun(uuid, jsonb) from public, anon, authenticated;
grant execute on function public.extend_proxy_usage_reservation(uuid, numeric) to service_role;
grant execute on function public.finalize_proxy_usage_overrun(uuid, jsonb) to service_role;
