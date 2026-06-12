-- Narrow Nap Apps marketplace visibility to the top 35 developer plugins.
-- Existing package/source rows remain preserved; non-selected plugins are hidden.

update public.plugin_catalog
set
  scope_status = case
    when slug = any (array[
      'github','coderabbit','codex-security','sentry','datadog','circleci','vercel','cloudflare',
      'supabase','neon-postgres','netlify','render','convex','temporal','openai-developers',
      'hugging-face','replit','base44','lovable','expo','build-ios-apps','build-macos-apps',
      'test-android-apps','nvidia','figma','linear','notion','slack','google-drive','stripe',
      'twilio-developer-kit','sendgrid','posthog','statsig','atlassian-rovo'
    ]) then 'included'
    else 'excluded'
  end,
  certification_status = case
    when slug = any (array[
      'github','coderabbit','codex-security','sentry','datadog','circleci','vercel','cloudflare',
      'supabase','neon-postgres','netlify','render','convex','temporal','openai-developers',
      'hugging-face','replit','base44','lovable','expo','build-ios-apps','build-macos-apps',
      'test-android-apps','nvidia','figma','linear','notion','slack','google-drive','stripe',
      'twilio-developer-kit','sendgrid','posthog','statsig','atlassian-rovo'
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
set status = 'disabled', revoked_at = coalesce(account.revoked_at, now()), updated_at = now()
from public.connector_definitions definition
join public.plugin_catalog catalog on catalog.id = definition.plugin_id
where account.connector_id = definition.id
  and catalog.scope_status = 'excluded';
