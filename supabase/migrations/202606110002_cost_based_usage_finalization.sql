-- Make hosted usage finalization cost-based and reservation-aware.

create or replace function public.record_proxy_usage_atomic(payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  target_session public.cli_sessions%rowtype;
  target_member public.organization_members%rowtype;
  target_grant public.access_grants%rowtype;
  individual_grant public.access_grants%rowtype;
  org_grant public.access_grants%rowtype;
  existing_event_id uuid;
  inserted_event_id uuid;
  active_seats int;
  target_billable_cents numeric(14,6);
  target_provider_cents numeric(14,6);
  target_billable_tokens bigint;
begin
  select *
    into target_session
    from public.cli_sessions
    where id = (payload->>'cli_session_id')::uuid;

  if target_session.id is null or target_session.revoked_at is not null or target_session.status = 'revoked' then
    raise exception 'session_revoked' using errcode = 'P0001';
  end if;

  select *
    into individual_grant
    from public.access_grants
    where account_kind = 'individual'
      and profile_id = target_session.profile_id
      and status = 'active'
      and (period_start is null or period_start <= now())
      and (period_end is null or period_end > now())
    order by period_end desc nulls last, created_at desc
    limit 1;

  if target_session.organization_id is not null then
    select *
      into target_member
      from public.organization_members
      where organization_id = target_session.organization_id
        and profile_id = target_session.profile_id
        and is_active = true;

    if target_member.id is not null then
      select *
        into org_grant
        from public.access_grants
        where account_kind = 'organization'
          and organization_id = target_session.organization_id
          and status = 'active'
          and (period_start is null or period_start <= now())
          and (period_end is null or period_end > now())
        order by period_end desc nulls last, created_at desc
        limit 1;
    end if;
  end if;

  if org_grant.id is not null then
    target_grant := org_grant;
  elsif individual_grant.id is not null then
    target_grant := individual_grant;
    target_member := null;
  elsif target_session.organization_id is not null and target_member.id is null then
    raise exception 'membership_required' using errcode = 'P0001';
  else
    raise exception 'access_required' using errcode = 'P0001';
  end if;

  if target_grant.account_kind = 'organization' and target_grant.seat_limit is not null then
    select count(*)
      into active_seats
      from public.organization_members
      where organization_id = target_grant.organization_id
        and is_active = true;

    if active_seats > target_grant.seat_limit then
      raise exception 'seat_limit_exceeded' using errcode = 'P0001';
    end if;
  end if;

  target_provider_cents := coalesce((payload->>'provider_cost_cents')::numeric, 0);
  target_billable_cents := coalesce((payload->>'billable_cost_cents')::numeric, 0);
  target_billable_tokens := coalesce((payload->>'billable_tokens')::bigint, 0);

  if target_billable_cents > 0 and target_grant.usage_budget_cents <= 0 then
    raise exception 'quota_exhausted' using errcode = 'P0001';
  end if;

  if target_billable_cents > 0
     and target_grant.usage_used_cents + target_grant.usage_reserved_cents + target_billable_cents > target_grant.usage_budget_cents then
    raise exception 'quota_exhausted' using errcode = 'P0001';
  end if;

  if payload ? 'idempotency_key' and nullif(payload->>'idempotency_key', '') is not null then
    select id
      into existing_event_id
      from public.usage_events
      where idempotency_key = payload->>'idempotency_key';

    if existing_event_id is not null then
      return jsonb_build_object(
        'usage_event_id', existing_event_id,
        'access_grant_id', target_grant.id,
        'account_kind', target_grant.account_kind,
        'duplicate', true
      );
    end if;
  end if;

  insert into public.usage_events (
    account_kind,
    profile_id,
    organization_id,
    organization_member_id,
    access_grant_id,
    subscription_id,
    billing_period_id,
    project_id,
    cli_session_id,
    device_id,
    event_type,
    model_provider,
    model_name,
    public_model_slug,
    upstream_model,
    reasoning_effort,
    input_tokens,
    output_tokens,
    cached_tokens,
    uncached_input_tokens,
    cached_input_tokens,
    reasoning_output_tokens,
    exact_total_tokens,
    billable_tokens,
    cost_cents,
    provider_cost_cents,
    billable_cost_cents,
    pricing_id,
    retail_multiplier,
    request_id,
    idempotency_key,
    duration_ms,
    status,
    metadata
  ) values (
    target_grant.account_kind,
    target_session.profile_id,
    case when target_grant.account_kind = 'organization' then target_grant.organization_id else null end,
    case when target_grant.account_kind = 'organization' then target_member.id else null end,
    target_grant.id,
    null,
    null,
    target_session.project_id,
    target_session.id,
    target_session.device_id,
    coalesce(payload->>'event_type', 'agent_action'),
    coalesce(payload->>'model_provider', 'nap-hosted-proxy'),
    coalesce(payload->>'model_name', payload->>'public_model_slug'),
    payload->>'public_model_slug',
    payload->>'upstream_model',
    nullif(payload->>'reasoning_effort', ''),
    coalesce((payload->>'input_tokens')::bigint, 0),
    coalesce((payload->>'output_tokens')::bigint, 0),
    coalesce((payload->>'cached_input_tokens')::bigint, 0),
    coalesce((payload->>'uncached_input_tokens')::bigint, 0),
    coalesce((payload->>'cached_input_tokens')::bigint, 0),
    coalesce((payload->>'reasoning_output_tokens')::bigint, 0),
    coalesce((payload->>'exact_total_tokens')::bigint, 0),
    target_billable_tokens,
    target_billable_cents,
    target_provider_cents,
    target_billable_cents,
    nullif(payload->>'pricing_id', '')::uuid,
    coalesce((payload->>'retail_multiplier')::numeric, 1.25),
    nullif(payload->>'request_id', ''),
    nullif(payload->>'idempotency_key', ''),
    coalesce((payload->>'duration_ms')::int, 0),
    coalesce(nullif(payload->>'status', '')::public.cli_run_status, 'completed'),
    coalesce(payload->'metadata', '{}'::jsonb)
  )
  returning id into inserted_event_id;

  if target_billable_cents > 0 then
    update public.access_grants
      set usage_used_cents = usage_used_cents + target_billable_cents,
          updated_at = now()
      where id = target_grant.id;

    if target_grant.account_kind = 'organization' then
      update public.organizations
        set usage_budget_cents = case when usage_budget_cents = 0 then target_grant.usage_budget_cents else usage_budget_cents end,
            usage_used_cents = usage_used_cents + target_billable_cents,
            used_tokens = used_tokens + target_billable_tokens,
            remaining_tokens = greatest(coalesce(included_tokens, 0) + coalesce(purchased_tokens, 0) - used_tokens - target_billable_tokens, 0),
            usage_budget_period_start = coalesce(usage_budget_period_start, target_grant.period_start),
            usage_budget_period_end = coalesce(usage_budget_period_end, target_grant.period_end),
            updated_at = now()
        where id = target_grant.organization_id;
    else
      update public.individual_accounts
        set used_tokens = used_tokens + target_billable_tokens,
            remaining_tokens = greatest(coalesce(included_tokens, 0) + coalesce(purchased_tokens, 0) - used_tokens - target_billable_tokens, 0),
            updated_at = now()
        where profile_id = target_session.profile_id;
    end if;
  end if;

  return jsonb_build_object(
    'usage_event_id', inserted_event_id,
    'access_grant_id', target_grant.id,
    'account_kind', target_grant.account_kind,
    'profile_id', target_session.profile_id,
    'organization_id', target_grant.organization_id,
    'organization_member_id', target_member.id,
    'provider_cost_cents', target_provider_cents,
    'billable_cost_cents', target_billable_cents,
    'billable_tokens', target_billable_tokens,
    'remaining_cost_cents', greatest(target_grant.usage_budget_cents - target_grant.usage_used_cents - target_billable_cents, 0),
    'duplicate', false
  );
end;
$$;

create or replace function public.finalize_proxy_usage_reservation(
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
  enriched_payload jsonb;
  record_result jsonb;
begin
  select *
    into target
    from public.proxy_usage_reservations
    where id = target_reservation_id
    for update;

  if target.id is null then
    raise exception 'reservation_not_found' using errcode = 'P0001';
  end if;

  if target.status = 'finalized' then
    return jsonb_build_object(
      'reservation_id', target.id,
      'status', target.status,
      'duplicate', true,
      'result', coalesce(target.metadata->'finalize_result', '{}'::jsonb)
    );
  end if;

  if target.status <> 'active' then
    return jsonb_build_object(
      'reservation_id', target.id,
      'status', target.status,
      'duplicate', false,
      'result', coalesce(target.metadata->'finalize_result', '{}'::jsonb)
    );
  end if;

  update public.access_grants
    set usage_reserved_cents = greatest(usage_reserved_cents - target.estimated_billable_cost_cents, 0),
        updated_at = now()
    where id = target.access_grant_id;

  enriched_payload := coalesce(payload, '{}'::jsonb) || jsonb_build_object(
    'cli_session_id', target.cli_session_id,
    'public_model_slug', coalesce(payload->>'public_model_slug', target.public_model_slug),
    'upstream_model', coalesce(payload->>'upstream_model', target.upstream_model),
    'idempotency_key', coalesce(nullif(payload->>'idempotency_key', ''), target.idempotency_key)
  );

  record_result := public.record_proxy_usage_atomic(enriched_payload);

  update public.proxy_usage_reservations
    set status = 'finalized',
        metadata = metadata || jsonb_build_object('finalize_result', record_result),
        updated_at = now()
    where id = target.id;

  return jsonb_build_object(
    'reservation_id', target.id,
    'status', 'finalized',
    'duplicate', coalesce((record_result->>'duplicate')::boolean, false),
    'result', record_result
  );
end;
$$;
