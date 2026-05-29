-- Service-role helper for manually granting hosted Nap access.

create or replace function public.grant_manual_access(
  target_account_kind public.account_kind,
  target_profile_id uuid default null,
  target_organization_id uuid default null,
  target_budget_cents numeric default 0,
  target_seat_limit int default null,
  target_period_start timestamptz default now(),
  target_period_end timestamptz default null,
  target_granted_by uuid default null,
  target_notes text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  target_grant_id uuid;
begin
  if target_account_kind = 'individual' and (target_profile_id is null or target_organization_id is not null) then
    raise exception 'individual grant requires profile_id only' using errcode = 'P0001';
  end if;

  if target_account_kind = 'organization' and target_organization_id is null then
    raise exception 'organization grant requires organization_id' using errcode = 'P0001';
  end if;

  insert into public.access_grants (
    account_kind,
    profile_id,
    organization_id,
    status,
    seat_limit,
    usage_budget_cents,
    usage_used_cents,
    period_start,
    period_end,
    granted_by,
    notes,
    metadata
  ) values (
    target_account_kind,
    target_profile_id,
    target_organization_id,
    'active',
    case when target_account_kind = 'organization' then target_seat_limit else null end,
    greatest(coalesce(target_budget_cents, 0), 0),
    0,
    target_period_start,
    target_period_end,
    target_granted_by,
    target_notes,
    jsonb_build_object('source', 'manual_admin_helper')
  )
  returning id into target_grant_id;

  if target_account_kind = 'organization' and target_seat_limit is not null then
    update public.organizations
      set seat_limit = target_seat_limit,
          subscription_status = 'active',
          updated_at = now()
      where id = target_organization_id;
  end if;

  return target_grant_id;
end;
$$;
