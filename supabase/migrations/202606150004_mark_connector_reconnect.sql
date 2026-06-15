create or replace function public.mark_connector_reconnect_required(
  p_connector_account_id uuid,
  p_reason text
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_updated integer;
begin
  update public.connector_accounts
  set status = 'reauthorization_required',
      metadata = coalesce(metadata, '{}'::jsonb) || jsonb_build_object('reconnect_reason', p_reason),
      updated_at = now()
  where id = p_connector_account_id
    and revoked_at is null;

  get diagnostics v_updated = row_count;
  return v_updated = 1;
end;
$$;

revoke all on function public.mark_connector_reconnect_required(uuid, text)
  from public, anon, authenticated;
grant execute on function public.mark_connector_reconnect_required(uuid, text)
  to service_role;
