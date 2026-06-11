-- Production check for hosted Nap manual access.
--
-- Replace the values in the params CTE before running in Supabase SQL editor.
-- This script writes only to a temporary table in the current SQL session.

create temp table if not exists nap_manual_access_health_check (
  check_type text,
  name text,
  ok boolean,
  details text
) on commit drop;

truncate nap_manual_access_health_check;

do $$
declare
  target_email text := 'user@example.com';
  target_profile_id uuid := null;
  target_cli_session_id uuid := null;
  resolved_profile_id uuid;
  resolved_email text;
  resolved_session_id uuid;
  resolver_result jsonb;
  required_name text;
  pricing_model text;
  session_order_column text;
  required_column text;
begin
  foreach required_name in array array[
    'public.access_grants',
    'public.cli_sessions',
    'public.model_pricing',
    'public.usage_events',
    'public.organization_members'
  ] loop
    insert into nap_manual_access_health_check
    select 'required_table', required_name, to_regclass(required_name) is not null, null;
  end loop;

  foreach required_column in array array[
    'access_grants.usage_budget_cents',
    'access_grants.usage_used_cents',
    'access_grants.usage_reserved_cents',
    'access_grants.account_kind',
    'access_grants.organization_id',
    'access_grants.profile_id',
    'cli_sessions.profile_id',
    'cli_sessions.organization_id',
    'model_pricing.upstream_model',
    'model_pricing.retail_multiplier',
    'usage_events.provider_cost_cents',
    'usage_events.billable_cost_cents',
    'usage_events.access_grant_id'
  ] loop
    insert into nap_manual_access_health_check
    select
      'required_column',
      'public.' || required_column,
      exists (
        select 1
        from information_schema.columns
        where table_schema = 'public'
          and table_name = split_part(required_column, '.', 1)
          and column_name = split_part(required_column, '.', 2)
      ),
      null;
  end loop;

  insert into nap_manual_access_health_check
  select 'required_function', 'public.resolve_proxy_access(uuid,uuid)', to_regprocedure('public.resolve_proxy_access(uuid,uuid)') is not null, null;

  foreach required_name in array array[
    'public.record_proxy_usage_atomic(jsonb)',
    'public.authorize_proxy_usage(jsonb)',
    'public.finalize_proxy_usage(jsonb)',
    'public.release_proxy_usage_reservation(uuid,text)'
  ] loop
    insert into nap_manual_access_health_check
    select 'required_function', required_name, to_regprocedure(required_name) is not null, null;
  end loop;

  insert into nap_manual_access_health_check
  select 'required_function', 'public.grant_manual_access_for_email(text,numeric,timestamp with time zone,timestamp with time zone,uuid,text)', to_regprocedure('public.grant_manual_access_for_email(text,numeric,timestamp with time zone,timestamp with time zone,uuid,text)') is not null, null;

  foreach pricing_model in array array[
    'gpt-5.5',
    'gpt-5.4',
    'gpt-5.4-mini',
    'gpt-5.3-codex',
    'MiniMax-M3',
    'MiniMax-M2.7'
  ] loop
    insert into nap_manual_access_health_check
    select 'pricing_row', pricing_model, exists (
      select 1
      from public.model_pricing mp
      where mp.upstream_model = pricing_model
        and mp.active = true
    ), null;
  end loop;

  insert into nap_manual_access_health_check
  select
    'retail_multiplier_default',
    'public.model_pricing.retail_multiplier',
    exists (
      select 1
      from information_schema.columns
      where table_schema = 'public'
        and table_name = 'model_pricing'
        and column_name = 'retail_multiplier'
        and column_default = '1.25'
    ),
    null;

  insert into nap_manual_access_health_check
  select
    'retail_multiplier_default',
    'public.usage_events.retail_multiplier',
    exists (
      select 1
      from information_schema.columns
      where table_schema = 'public'
        and table_name = 'usage_events'
        and column_name = 'retail_multiplier'
        and column_default = '1.25'
    ),
    null;

  insert into nap_manual_access_health_check
  select
    'retail_multiplier_rows',
    'public.model_pricing.active_rows',
    not exists (
      select 1
      from public.model_pricing
      where active = true
        and retail_multiplier <> 1.25
    ),
    null;

  select p.id, p.email
    into resolved_profile_id, resolved_email
    from public.profiles p
    where p.id = coalesce(target_profile_id, p.id)
      and (target_profile_id is not null or lower(p.email) = lower(target_email))
    order by p.created_at desc
    limit 1;

  insert into nap_manual_access_health_check
  values ('profile', coalesce(resolved_email, target_email), resolved_profile_id is not null, resolved_profile_id::text);

  select case
      when exists (
        select 1 from information_schema.columns
        where table_schema = 'public' and table_name = 'cli_sessions' and column_name = 'created_at'
      ) then 'created_at'
      when exists (
        select 1 from information_schema.columns
        where table_schema = 'public' and table_name = 'cli_sessions' and column_name = 'updated_at'
      ) then 'updated_at'
      when exists (
        select 1 from information_schema.columns
        where table_schema = 'public' and table_name = 'cli_sessions' and column_name = 'last_seen_at'
      ) then 'last_seen_at'
      else 'id'
    end
    into session_order_column;

  execute format(
    'select cs.id
       from public.cli_sessions cs
      where cs.profile_id = $1
        and ($2 is null or cs.id = $2)
      order by cs.%I desc
      limit 1',
    session_order_column
  )
    into resolved_session_id
    using resolved_profile_id, target_cli_session_id;

  insert into nap_manual_access_health_check
  values ('cli_session', coalesce(resolved_session_id::text, 'not found'), resolved_session_id is not null, null);

  if to_regprocedure('public.resolve_proxy_access(uuid,uuid)') is null then
    insert into nap_manual_access_health_check
    values ('resolver_result', 'resolve_proxy_access', false, 'function missing');
  elsif resolved_profile_id is null or resolved_session_id is null then
    insert into nap_manual_access_health_check
    values ('resolver_result', 'resolve_proxy_access', false, 'profile or cli session missing');
  else
    execute 'select public.resolve_proxy_access($1, $2)'
      into resolver_result
      using resolved_profile_id, resolved_session_id;

    insert into nap_manual_access_health_check
    values (
      'resolver_result',
      'resolve_proxy_access',
      resolver_result->>'allowed' = 'true',
      resolver_result::text
    );
  end if;
end $$;

select *
from nap_manual_access_health_check
order by check_type, name;
