-- Restrict marketplace visibility to the approved Nap 30 milestone.
-- Package rows are preserved so exclusions remain reversible.

update public.plugin_catalog
set
  scope_status = case
    when slug = any (array[
      'github','slack','google-drive','figma','linear','notion','stripe','supabase','vercel',
      'build-macos-apps','build-web-apps','build-web-data-visualization','circleci','coderabbit',
      'codex-security','expo','game-studio','hyperframes','magicpath','mixpanel-headless',
      'nvidia','plugin-eval','remotion','render','sentry','superpowers','temporal',
      'test-android-apps','twilio-developer-kit','zotero'
    ]) then 'included'
    else 'excluded'
  end,
  certification_status = case
    when slug = any (array[
      'build-macos-apps','build-web-apps','build-web-data-visualization','circleci','coderabbit',
      'codex-security','expo','game-studio','hyperframes','magicpath','mixpanel-headless',
      'nvidia','plugin-eval','remotion','render','sentry','superpowers','temporal',
      'test-android-apps','twilio-developer-kit','zotero'
    ]) then 'certified'
    when slug = any (array[
      'github','slack','google-drive','figma','linear','notion','stripe','supabase','vercel'
    ]) then 'pending_provider_setup'
    else 'blocked'
  end,
  updated_at = now();

update public.plugin_installations installation
set enabled = false, updated_at = now()
from public.plugin_catalog catalog
where installation.plugin_id = catalog.id
  and catalog.scope_status = 'excluded';

update public.connector_accounts account
set status = 'revoked', revoked_at = coalesce(account.revoked_at, now()), updated_at = now()
from public.connector_definitions definition
join public.plugin_catalog catalog on catalog.id = definition.plugin_id
where account.connector_id = definition.id
  and catalog.scope_status = 'excluded';
