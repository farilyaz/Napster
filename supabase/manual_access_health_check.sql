-- Production read-only check for hosted Nap manual access.
--
-- Replace the values in the params CTE before running in Supabase SQL editor.
-- This does not create or update data.

with params as (
  select
    'user@example.com'::text as target_email,
    null::uuid as target_profile_id,
    null::uuid as target_cli_session_id
),
resolved_profile as (
  select p.id, p.email
  from public.profiles p
  join params on true
  where p.id = coalesce(params.target_profile_id, p.id)
    and (params.target_profile_id is not null or lower(p.email) = lower(params.target_email))
  order by p.created_at desc
  limit 1
),
latest_session as (
  select cs.*
  from public.cli_sessions cs
  join resolved_profile p on p.id = cs.profile_id
  join params on true
  where params.target_cli_session_id is null or cs.id = params.target_cli_session_id
  order by cs.created_at desc
  limit 1
)
select 'required_table' as check_type, name, to_regclass(name) is not null as ok
from (values
  ('public.access_grants'),
  ('public.cli_sessions'),
  ('public.model_pricing'),
  ('public.usage_events'),
  ('public.organization_members')
) as required(name)
union all
select 'required_function', 'public.resolve_proxy_access(uuid,uuid)', to_regprocedure('public.resolve_proxy_access(uuid,uuid)') is not null
union all
select 'required_function', 'public.record_proxy_usage_atomic(jsonb)', to_regprocedure('public.record_proxy_usage_atomic(jsonb)') is not null
union all
select 'pricing_row', upstream_model, exists (
  select 1
  from public.model_pricing mp
  where mp.upstream_model = pricing.upstream_model
    and mp.active = true
)
from (values ('gpt-5.5'), ('gpt-5.4-mini'), ('gpt-5.3-codex')) as pricing(upstream_model)
union all
select 'profile', coalesce((select email from resolved_profile), 'not found'), exists (select 1 from resolved_profile)
union all
select 'cli_session', coalesce((select id::text from latest_session), 'not found'), exists (select 1 from latest_session)
union all
select 'resolver_result', coalesce((select public.resolve_proxy_access(profile_id, id)::text from latest_session), 'not runnable'), exists (
  select 1
  from latest_session
  where public.resolve_proxy_access(profile_id, id)->>'allowed' = 'true'
);
