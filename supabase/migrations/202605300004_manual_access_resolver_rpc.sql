-- Read-only hosted proxy access resolver for manual Nap grants.
--
-- The API proxy calls this before touching OpenAI. It returns structured,
-- non-secret diagnostics so production can distinguish missing grants from
-- membership, seat, quota, session, or schema/configuration issues.

create or replace function public.resolve_proxy_access(
  target_profile_id uuid,
  target_cli_session_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  target_session public.cli_sessions%rowtype;
  target_member public.organization_members%rowtype;
  target_organization public.organizations%rowtype;
  individual_grant public.access_grants%rowtype;
  org_grant public.access_grants%rowtype;
  target_grant public.access_grants%rowtype;
  active_seats int := null;
  budget_cents numeric(14,6) := 0;
  used_cents numeric(14,6) := 0;
  remaining_cents numeric(14,6) := 0;
  reason text := null;
begin
  select *
    into target_session
    from public.cli_sessions
    where id = target_cli_session_id;

  if target_session.id is null or target_session.profile_id is distinct from target_profile_id then
    reason := 'session_not_found';
  elsif target_session.revoked_at is not null or target_session.status = 'revoked' then
    reason := 'session_revoked';
  end if;

  if reason is null and target_session.organization_id is not null then
    select *
      into target_organization
      from public.organizations
      where id = target_session.organization_id;

    if target_organization.id is not null then
      select *
        into target_member
        from public.organization_members
        where organization_id = target_session.organization_id
          and profile_id = target_session.profile_id
          and is_active = true;
    end if;
  end if;

  if reason is null then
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

    if target_session.organization_id is not null and target_member.id is not null then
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

    if org_grant.id is not null then
      target_grant := org_grant;
    elsif individual_grant.id is not null then
      target_grant := individual_grant;
      target_member := null;
    elsif target_session.organization_id is not null and target_organization.id is null then
      reason := 'organization_required';
    elsif target_session.organization_id is not null and target_member.id is null then
      reason := 'membership_required';
    else
      reason := 'access_required';
    end if;
  end if;

  if reason is null and target_grant.account_kind = 'organization' and target_grant.seat_limit is not null then
    select count(*)
      into active_seats
      from public.organization_members
      where organization_id = target_grant.organization_id
        and is_active = true;

    if active_seats > target_grant.seat_limit then
      reason := 'seat_limit_exceeded';
    end if;
  end if;

  if reason is null then
    budget_cents := coalesce(target_grant.usage_budget_cents, 0);
    used_cents := coalesce(target_grant.usage_used_cents, 0);
    remaining_cents := greatest(budget_cents - used_cents, 0);

    if budget_cents <= 0 or used_cents >= budget_cents then
      reason := 'quota_exhausted';
    end if;
  end if;

  return jsonb_build_object(
    'allowed', reason is null,
    'reason', reason,
    'profileId', target_profile_id,
    'cliSessionId', target_cli_session_id,
    'accountKind', case when reason is null then target_grant.account_kind else null end,
    'accessGrantId', case when reason is null then target_grant.id else null end,
    'organizationId', case
      when reason is null and target_grant.account_kind = 'organization' then target_grant.organization_id
      else null
    end,
    'organizationMemberId', case
      when reason is null and target_grant.account_kind = 'organization' then target_member.id
      else null
    end,
    'seatLimit', case when reason is null then coalesce(target_grant.seat_limit, target_organization.seat_limit) else null end,
    'budgetCents', budget_cents,
    'usedCents', used_cents,
    'remainingCents', remaining_cents,
    'diagnostics', jsonb_build_object(
      'session_ok', target_session.id is not null and target_session.profile_id is not distinct from target_profile_id and target_session.revoked_at is null and coalesce(target_session.status, '') <> 'revoked',
      'organization_ok', target_session.organization_id is null or target_organization.id is not null,
      'membership_ok', target_session.organization_id is null or target_member.id is not null or individual_grant.id is not null,
      'individual_grant_ok', individual_grant.id is not null,
      'organization_grant_ok', org_grant.id is not null,
      'access_grant_ok', target_grant.id is not null,
      'seat_ok', reason is distinct from 'seat_limit_exceeded',
      'balance_ok', reason is distinct from 'quota_exhausted',
      'active_seats', active_seats
    )
  );
end;
$$;
