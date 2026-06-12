create or replace function public.install_marketplace_plugin(
  p_profile_id uuid,
  p_plugin_slug text
)
returns table (plugin_slug text, enabled boolean)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_plugin_id uuid;
  v_plugin_version_id uuid;
begin
  select catalog.id
    into v_plugin_id
  from public.plugin_catalog catalog
  where catalog.slug = p_plugin_slug
    and catalog.scope_status = 'included'
    and catalog.certification_status = 'certified';

  if v_plugin_id is null then
    raise exception using errcode = 'P0002', message = 'plugin_not_found';
  end if;

  select versions.id
    into v_plugin_version_id
  from public.plugin_versions versions
  where versions.plugin_id = v_plugin_id
    and versions.deprecated_at is null
  order by versions.published_at desc
  limit 1;

  if v_plugin_version_id is null then
    raise exception using errcode = 'P0002', message = 'plugin_bundle_unavailable';
  end if;

  insert into public.plugin_installations (
    plugin_id,
    plugin_version_id,
    profile_id,
    enabled,
    installed_at,
    updated_at,
    uninstalled_at
  ) values (
    v_plugin_id,
    v_plugin_version_id,
    p_profile_id,
    true,
    now(),
    now(),
    null
  )
  on conflict (profile_id, plugin_id)
    where profile_id is not null and uninstalled_at is null
  do update set
    plugin_version_id = excluded.plugin_version_id,
    enabled = true,
    updated_at = now();

  return query select p_plugin_slug, true;
end;
$$;

create or replace function public.uninstall_marketplace_plugin(
  p_profile_id uuid,
  p_plugin_slug text
)
returns table (plugin_slug text, enabled boolean)
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.plugin_installations installations
  set enabled = false,
      uninstalled_at = now(),
      updated_at = now()
  from public.plugin_catalog catalog
  where installations.plugin_id = catalog.id
    and installations.profile_id = p_profile_id
    and installations.uninstalled_at is null
    and catalog.slug = p_plugin_slug;

  if not found then
    raise exception using errcode = 'P0002', message = 'plugin_installation_not_found';
  end if;

  return query select p_plugin_slug, false;
end;
$$;

revoke all on function public.install_marketplace_plugin(uuid, text) from public, anon, authenticated;
revoke all on function public.uninstall_marketplace_plugin(uuid, text) from public, anon, authenticated;
grant execute on function public.install_marketplace_plugin(uuid, text) to service_role;
grant execute on function public.uninstall_marketplace_plugin(uuid, text) to service_role;
