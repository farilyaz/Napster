-- Enrich the existing access resolver with the single plan-usage contract used
-- by CLI status and dashboard reporting.
create or replace function public.resolve_proxy_entitlement(
  target_profile_id uuid,
  target_cli_session_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  access_result jsonb;
  target_grant public.access_grants%rowtype;
  token_used bigint := 0;
  request_count bigint := 0;
  plan_name text;
  plan_slug text;
begin
  access_result := public.resolve_proxy_access(target_profile_id, target_cli_session_id);
  if not coalesce((access_result->>'allowed')::boolean, false) then return access_result; end if;

  select * into target_grant from public.access_grants
  where id = (access_result->>'accessGrantId')::uuid;
  select coalesce(sum(exact_total_tokens), 0), count(*)
  into token_used, request_count
  from public.usage_events where access_grant_id = target_grant.id;
  plan_name := coalesce(nullif(target_grant.metadata->>'planName', ''), 'Manual access');
  plan_slug := coalesce(nullif(target_grant.metadata->>'planSlug', ''), 'manual');

  return access_result || jsonb_build_object(
    'planName', plan_name,
    'planSlug', plan_slug,
    'periodStart', target_grant.period_start,
    'periodEnd', target_grant.period_end,
    'budgetCents', target_grant.usage_budget_cents,
    'usedCents', target_grant.usage_used_cents,
    'reservedCents', target_grant.usage_reserved_cents,
    'remainingCents', greatest(target_grant.usage_budget_cents - target_grant.usage_used_cents - target_grant.usage_reserved_cents, 0),
    'tokenUsedTokens', token_used,
    'requestCount', request_count
  );
end;
$$;

revoke all on function public.resolve_proxy_entitlement(uuid, uuid) from public, anon, authenticated;
grant execute on function public.resolve_proxy_entitlement(uuid, uuid) to service_role;
