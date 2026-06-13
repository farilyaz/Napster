-- Local skill plugins are package-certified and never create hosted connector accounts.

update public.plugin_catalog
set
  integration_type = 'local_skills',
  certification_status = 'certified',
  metadata = coalesce(metadata, '{}'::jsonb) || jsonb_build_object(
    'providerSetup', 'not_required',
    'localPrerequisites', true,
    'surfaces', jsonb_build_object('apps', false, 'mcp', false, 'skills', true)
  ),
  updated_at = now()
where slug = any (array[
  'build-macos-apps','build-web-apps','build-web-data-visualization','circleci','coderabbit',
  'codex-security','expo','game-studio','hyperframes','magicpath','mixpanel-headless',
  'nvidia','plugin-eval','remotion','render','sentry','superpowers','temporal',
  'test-android-apps','twilio-developer-kit','zotero'
]);
