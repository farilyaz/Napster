-- Provider applications and Vercel credentials are configured. This enables OAuth
-- connection testing while MCP tools remain gated on full certification.

update public.plugin_catalog
set
  certification_status = 'configured',
  metadata = coalesce(metadata, '{}'::jsonb) || jsonb_build_object(
    'providerApplicationStatus', 'pending',
    'credentialsConfigured', true
  ),
  updated_at = now()
where slug = any (array[
  'github','slack','google-drive','figma','linear','notion','supabase','vercel'
])
  and scope_status = 'included';

update public.connector_definitions definition
set
  status = 'active',
  configuration = coalesce(configuration, '{}'::jsonb) || jsonb_build_object(
    'providerApplicationStatus', 'pending',
    'setupStatus', 'configured'
  ),
  updated_at = now()
from public.plugin_catalog catalog
where definition.plugin_id = catalog.id
  and catalog.slug = any (array[
    'github','slack','google-drive','figma','linear','notion','supabase','vercel'
  ])
  and catalog.scope_status = 'included';
