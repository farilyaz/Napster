create or replace function public.certify_hosted_connector(
  p_plugin_slug text,
  p_provider_application_approved boolean,
  p_sandbox_verified_at timestamptz,
  p_production_verified_at timestamptz
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_plugin_id uuid;
  v_connector_id uuid;
begin
  if not p_provider_application_approved
     or p_sandbox_verified_at is null
     or p_production_verified_at is null then
    raise exception 'connector certification evidence is incomplete';
  end if;

  select id into v_plugin_id
  from public.plugin_catalog
  where slug = p_plugin_slug
    and scope_status = 'included'
    and integration_type = 'hosted_connector'
  for update;

  if v_plugin_id is null then
    raise exception 'hosted connector is not in the approved marketplace scope';
  end if;

  select id into v_connector_id
  from public.connector_definitions
  where plugin_id = v_plugin_id
    and status in ('pending', 'active')
  for update;

  if v_connector_id is null then
    raise exception 'connector definition is missing or blocked';
  end if;

  if not exists (
    select 1 from public.connector_tools
    where connector_id = v_connector_id and status in ('pending', 'active')
  ) then
    raise exception 'connector has no reviewed tools';
  end if;

  update public.plugin_catalog
  set certification_status = 'certified',
      metadata = metadata || jsonb_build_object(
        'providerApplicationApproved', true,
        'sandboxVerifiedAt', p_sandbox_verified_at,
        'productionVerifiedAt', p_production_verified_at
      ),
      updated_at = now()
  where id = v_plugin_id;

  update public.connector_definitions
  set status = 'active', updated_at = now()
  where id = v_connector_id;

  update public.connector_tools
  set status = 'active', updated_at = now()
  where connector_id = v_connector_id and status = 'pending';
end;
$$;

revoke all on function public.certify_hosted_connector(text, boolean, timestamptz, timestamptz)
  from public, anon, authenticated;
grant execute on function public.certify_hosted_connector(text, boolean, timestamptz, timestamptz)
  to service_role;
