-- Keep connector definitions for rollback while preventing excluded plugins from authenticating.

update public.connector_definitions definition
set status = 'retired', updated_at = now()
from public.plugin_catalog catalog
where definition.plugin_id = catalog.id
  and catalog.slug <> all (array[
    'github','slack','google-drive','figma','linear','notion','stripe','supabase','vercel'
  ]);

update public.connector_definitions definition
set
  status = 'pending',
  configuration = coalesce(definition.configuration, '{}'::jsonb) || jsonb_build_object(
    'providerApplicationStatus', 'not_registered',
    'setupStatus', 'pending_provider_setup'
  ),
  updated_at = now()
from public.plugin_catalog catalog
where definition.plugin_id = catalog.id
  and catalog.slug = any (array[
    'github','slack','google-drive','figma','linear','notion','stripe','supabase','vercel'
  ]);
