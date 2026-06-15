-- Generated from data/hosted-connectors.json. Do not edit provider values here.

insert into public.connector_definitions (
  connector_key, plugin_id, provider, auth_type, authorization_url, token_url, revocation_url,
  default_scopes, status, configuration
)
select seed.connector_key, catalog.id, seed.provider, 'oauth2_pkce', seed.authorization_url,
       seed.token_url, seed.revocation_url, seed.default_scopes, 'pending', seed.configuration
from (values
  ('nap_connector_a243179642ad160b', 'figma', 'https://www.figma.com/oauth', 'https://api.figma.com/v1/oauth/token', null, array['current_user:read','file_content:read','file_metadata:read','file_comments:read','file_comments:write','library_content:read','library_assets:read']::text[], '{"identityUrl":"https://api.figma.com/v1/me","identityIdField":"id","identityDisplayNameField":"handle","identityMethod":"GET","identityBody":null,"identityRootField":null,"identityHeaders":{},"extraAuthorizationParams":{},"tokenClientAuth":"client_secret_post","providerApplicationStatus":"not_registered","setupStatus":"pending_provider_setup"}'::jsonb),
  ('nap_connector_4946c90d0bf73884', 'github', 'https://github.com/login/oauth/authorize', 'https://github.com/login/oauth/access_token', null, array[]::text[], '{"identityUrl":"https://api.github.com/user","identityIdField":"id","identityDisplayNameField":"login","identityMethod":"GET","identityBody":null,"identityRootField":null,"identityHeaders":{},"extraAuthorizationParams":{},"tokenClientAuth":"client_secret_post","providerApplicationStatus":"not_registered","setupStatus":"pending_provider_setup"}'::jsonb),
  ('nap_connector_f165194a7f14f959', 'google-drive', 'https://accounts.google.com/o/oauth2/v2/auth', 'https://oauth2.googleapis.com/token', 'https://oauth2.googleapis.com/revoke', array['openid','email','https://www.googleapis.com/auth/drive.metadata.readonly','https://www.googleapis.com/auth/drive.file']::text[], '{"identityUrl":"https://www.googleapis.com/oauth2/v2/userinfo","identityIdField":"id","identityDisplayNameField":"email","identityMethod":"GET","identityBody":null,"identityRootField":null,"identityHeaders":{},"extraAuthorizationParams":{"access_type":"offline","prompt":"consent"},"tokenClientAuth":"client_secret_post","providerApplicationStatus":"not_registered","setupStatus":"pending_provider_setup"}'::jsonb),
  ('nap_connector_16ddcd84f5467cfb', 'linear', 'https://linear.app/oauth/authorize', 'https://api.linear.app/oauth/token', 'https://api.linear.app/oauth/revoke', array['read','write','issues:create','comments:create']::text[], '{"identityUrl":"https://api.linear.app/graphql","identityIdField":"id","identityDisplayNameField":"email","identityMethod":"POST","identityBody":"{\"query\":\"query NapViewer { viewer { id email } }\"}","identityRootField":"data.viewer","identityHeaders":{},"extraAuthorizationParams":{},"tokenClientAuth":"client_secret_post","providerApplicationStatus":"not_registered","setupStatus":"pending_provider_setup"}'::jsonb),
  ('nap_connector_d7dc648ac74a9c54', 'notion', 'https://api.notion.com/v1/oauth/authorize', 'https://api.notion.com/v1/oauth/token', null, array[]::text[], '{"identityUrl":"https://api.notion.com/v1/users/me","identityIdField":"id","identityDisplayNameField":"name","identityMethod":"GET","identityBody":null,"identityRootField":null,"identityHeaders":{"Notion-Version":"2025-09-03"},"extraAuthorizationParams":{"owner":"user"},"tokenClientAuth":"client_secret_basic","providerApplicationStatus":"not_registered","setupStatus":"pending_provider_setup"}'::jsonb),
  ('nap_connector_ffa836e7ff08311e', 'slack', 'https://slack.com/oauth/v2/authorize', 'https://slack.com/api/oauth.v2.access', 'https://slack.com/api/auth.revoke', array['channels:read','channels:history','chat:write','users:read']::text[], '{"identityUrl":"https://slack.com/api/auth.test","identityIdField":"user_id","identityDisplayNameField":"user","identityMethod":"GET","identityBody":null,"identityRootField":null,"identityHeaders":{},"extraAuthorizationParams":{},"tokenClientAuth":"client_secret_post","providerApplicationStatus":"not_registered","setupStatus":"pending_provider_setup"}'::jsonb),
  ('nap_connector_b67f1c64a461c9a4', 'supabase', 'https://api.supabase.com/v1/oauth/authorize', 'https://api.supabase.com/v1/oauth/token', null, array[]::text[], '{"identityUrl":"https://api.supabase.com/v1/organizations","identityIdField":"id","identityDisplayNameField":"name","identityMethod":"GET","identityBody":null,"identityRootField":"0","identityHeaders":{},"extraAuthorizationParams":{},"tokenClientAuth":"client_secret_basic","providerApplicationStatus":"not_registered","setupStatus":"pending_provider_setup"}'::jsonb),
  ('nap_connector_15bec18756299e32', 'vercel', 'https://vercel.com/integrations/nap/new', 'https://api.vercel.com/v2/oauth/access_token', null, array[]::text[], '{"identityUrl":"https://api.vercel.com/v2/user","identityIdField":"id","identityDisplayNameField":"username","identityMethod":"GET","identityBody":null,"identityRootField":"user","identityHeaders":{},"extraAuthorizationParams":{},"tokenClientAuth":"client_secret_post","providerApplicationStatus":"not_registered","setupStatus":"pending_provider_setup"}'::jsonb)
) as seed(connector_key, plugin_slug, authorization_url, token_url, revocation_url, default_scopes, configuration)
join public.plugin_catalog catalog on catalog.slug = seed.plugin_slug
on conflict (connector_key) do update set
  plugin_id = excluded.plugin_id,
  provider = excluded.provider,
  auth_type = excluded.auth_type,
  authorization_url = excluded.authorization_url,
  token_url = excluded.token_url,
  revocation_url = excluded.revocation_url,
  default_scopes = excluded.default_scopes,
  status = excluded.status,
  configuration = excluded.configuration,
  updated_at = now();
