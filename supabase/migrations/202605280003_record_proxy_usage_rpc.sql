-- Atomic hosted proxy usage recording for organization billing.

create or replace function public.record_proxy_usage_atomic(payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  target_session public.cli_sessions%rowtype;
  target_member public.organization_members%rowtype;
  target_org public.organizations%rowtype;
  target_subscription public.subscriptions%rowtype;
  target_period public.billing_periods%rowtype;
  existing_event_id uuid;
  inserted_event_id uuid;
  target_budget_cents numeric(14,6);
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

  if target_session.organization_id is null then
    raise exception 'organization_required' using errcode = 'P0001';
  end if;

  select *
    into target_member
    from public.organization_members
    where organization_id = target_session.organization_id
      and profile_id = target_session.profile_id
      and is_active = true;

  if target_member.id is null then
    raise exception 'membership_required' using errcode = 'P0001';
  end if;

  select *
    into target_org
    from public.organizations
    where id = target_session.organization_id;

  if target_org.id is null then
    raise exception 'organization_required' using errcode = 'P0001';
  end if;

  select *
    into target_subscription
    from public.subscriptions
    where account_kind = 'organization'
      and organization_id = target_org.id
      and status in ('active', 'trialing')
    order by current_period_end desc nulls last, created_at desc
    limit 1;

  if target_subscription.id is null then
    raise exception 'subscription_required' using errcode = 'P0001';
  end if;

  select *
    into target_period
    from public.billing_periods
    where subscription_id = target_subscription.id
      and (period_start is null or period_start <= now())
      and (period_end is null or period_end > now())
    order by period_start desc
    limit 1;

  target_provider_cents := coalesce((payload->>'provider_cost_cents')::numeric, 0);
  target_billable_cents := coalesce((payload->>'billable_cost_cents')::numeric, 0);
  target_billable_tokens := coalesce((payload->>'billable_tokens')::bigint, 0);
  target_budget_cents := coalesce(nullif(target_org.usage_budget_cents, 0), target_subscription.amount_cents, 0);

  if target_billable_cents > 0 and target_budget_cents <= 0 then
    raise exception 'quota_exhausted' using errcode = 'P0001';
  end if;

  if target_billable_cents > 0 and target_org.usage_used_cents + target_billable_cents > target_budget_cents then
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
        'organization_id', target_org.id,
        'duplicate', true
      );
    end if;
  end if;

  insert into public.usage_events (
    account_kind,
    profile_id,
    organization_id,
    organization_member_id,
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
    'organization',
    target_session.profile_id,
    target_org.id,
    target_member.id,
    target_subscription.id,
    target_period.id,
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
    update public.organizations
      set usage_budget_cents = case when usage_budget_cents = 0 then target_budget_cents else usage_budget_cents end,
          usage_used_cents = usage_used_cents + target_billable_cents,
          usage_budget_period_start = coalesce(usage_budget_period_start, target_subscription.current_period_start),
          usage_budget_period_end = coalesce(usage_budget_period_end, target_subscription.current_period_end),
          updated_at = now()
      where id = target_org.id;
  end if;

  return jsonb_build_object(
    'usage_event_id', inserted_event_id,
    'organization_id', target_org.id,
    'organization_member_id', target_member.id,
    'provider_cost_cents', target_provider_cents,
    'billable_cost_cents', target_billable_cents,
    'remaining_cost_cents', greatest(target_budget_cents - target_org.usage_used_cents - target_billable_cents, 0),
    'duplicate', false
  );
end;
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
      billing_period_id, usage_event_id, reason, tokens_delta, description, metadata
    ) values (
      new.account_kind, new.profile_id, new.organization_id, new.subscription_id,
      new.billing_period_id, new.id, 'usage', -new.billable_tokens, 'Nap hosted usage',
      jsonb_build_object(
        'public_model_slug', new.public_model_slug,
        'upstream_model', new.upstream_model,
        'provider_cost_cents', new.provider_cost_cents,
        'billable_cost_cents', new.billable_cost_cents
      )
    );
  end if;

  insert into public.usage_rollups_daily (
    account_kind, profile_id, organization_id, usage_date,
    input_tokens, output_tokens, cached_tokens, billable_tokens,
    cost_cents, action_count, security_review_count,
    uncached_input_tokens, cached_input_tokens, reasoning_output_tokens,
    exact_total_tokens, provider_cost_cents, billable_cost_cents
  ) values (
    new.account_kind, new.profile_id, new.organization_id, new.created_at::date,
    new.input_tokens, new.output_tokens, new.cached_tokens, new.billable_tokens,
    new.cost_cents, 1, case when new.security_review then 1 else 0 end,
    new.uncached_input_tokens, new.cached_input_tokens, new.reasoning_output_tokens,
    new.exact_total_tokens, new.provider_cost_cents, new.billable_cost_cents
  )
  on conflict (account_kind, account_id, usage_date) do update set
    input_tokens = usage_rollups_daily.input_tokens + excluded.input_tokens,
    output_tokens = usage_rollups_daily.output_tokens + excluded.output_tokens,
    cached_tokens = usage_rollups_daily.cached_tokens + excluded.cached_tokens,
    billable_tokens = usage_rollups_daily.billable_tokens + excluded.billable_tokens,
    cost_cents = usage_rollups_daily.cost_cents + excluded.cost_cents,
    action_count = usage_rollups_daily.action_count + 1,
    security_review_count = usage_rollups_daily.security_review_count + excluded.security_review_count,
    uncached_input_tokens = usage_rollups_daily.uncached_input_tokens + excluded.uncached_input_tokens,
    cached_input_tokens = usage_rollups_daily.cached_input_tokens + excluded.cached_input_tokens,
    reasoning_output_tokens = usage_rollups_daily.reasoning_output_tokens + excluded.reasoning_output_tokens,
    exact_total_tokens = usage_rollups_daily.exact_total_tokens + excluded.exact_total_tokens,
    provider_cost_cents = usage_rollups_daily.provider_cost_cents + excluded.provider_cost_cents,
    billable_cost_cents = usage_rollups_daily.billable_cost_cents + excluded.billable_cost_cents,
    updated_at = now();

  return new;
end;
$$;
