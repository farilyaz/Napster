-- Preserve Stripe records for audit and rollback while removing every active surface.

update public.plugin_catalog
set
  scope_status = 'excluded',
  certification_status = 'blocked',
  metadata = coalesce(metadata, '{}'::jsonb) || jsonb_build_object(
    'scopeReason', 'removed_from_current_nap_scope',
    'retiredAt', now()
  ),
  updated_at = now()
where slug = 'stripe';

update public.plugin_installations installation
set enabled = false, updated_at = now()
from public.plugin_catalog catalog
where installation.plugin_id = catalog.id
  and catalog.slug = 'stripe';

update public.connector_tools tool
set status = 'retired', updated_at = now()
from public.connector_definitions definition
join public.plugin_catalog catalog on catalog.id = definition.plugin_id
where tool.connector_id = definition.id
  and catalog.slug = 'stripe';

update public.connector_accounts account
set
  status = 'revoked',
  revoked_at = coalesce(revoked_at, now()),
  updated_at = now()
from public.connector_definitions definition
join public.plugin_catalog catalog on catalog.id = definition.plugin_id
where account.connector_id = definition.id
  and catalog.slug = 'stripe'
  and account.status <> 'revoked';

update public.connector_definitions definition
set
  status = 'retired',
  configuration = coalesce(configuration, '{}'::jsonb) || jsonb_build_object(
    'setupStatus', 'retired',
    'retiredReason', 'removed_from_current_nap_scope'
  ),
  updated_at = now()
from public.plugin_catalog catalog
where definition.plugin_id = catalog.id
  and catalog.slug = 'stripe';
