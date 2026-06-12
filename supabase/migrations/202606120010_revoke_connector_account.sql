create or replace function public.revoke_connector_account(
  p_connector_account_id uuid,
  p_profile_id uuid,
  p_organization_id uuid
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_account public.connector_accounts%rowtype;
begin
  select * into v_account
  from public.connector_accounts
  where id = p_connector_account_id
    and revoked_at is null
    and (
      (p_organization_id is null and profile_id = p_profile_id and organization_id is null)
      or (p_organization_id is not null and organization_id = p_organization_id)
    )
  for update;

  if not found then
    return false;
  end if;

  delete from public.connector_credentials
  where connector_account_id = v_account.id;

  update public.connector_accounts
  set status = 'revoked',
      revoked_at = now(),
      updated_at = now()
  where id = v_account.id;

  insert into public.connector_audit_events (
    profile_id,
    organization_id,
    connector_account_id,
    event_type,
    outcome
  ) values (
    p_profile_id,
    v_account.organization_id,
    v_account.id,
    'connector.revoked',
    'succeeded'
  );

  return true;
end;
$$;

revoke all on function public.revoke_connector_account(uuid, uuid, uuid)
  from public, anon, authenticated;
grant execute on function public.revoke_connector_account(uuid, uuid, uuid)
  to service_role;
