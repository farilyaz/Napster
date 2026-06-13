-- Generated from data/connector-tools.json. Tool rows remain pending until provider certification.

insert into public.connector_tools (
  connector_id, tool_name, adapter_key, title, description, input_schema, required_scopes,
  read_only, destructive, idempotent, externally_visible, requires_confirmation, status
)
select definition.id, seed.tool_name, seed.adapter_key, seed.title, seed.description,
       seed.input_schema, seed.required_scopes, seed.read_only, seed.destructive,
       seed.idempotent, seed.externally_visible, seed.requires_confirmation, 'pending'
from (values
  ('nap_connector_4946c90d0bf73884', 'list_repositories', 'github.list_repositories', 'List repositories', 'List repositories', '{"type":"object","properties":{"per_page":{"type":"integer","minimum":1,"maximum":100}},"required":[],"additionalProperties":false}'::jsonb, array[]::text[], true, false, true, false, false),
  ('nap_connector_4946c90d0bf73884', 'create_issue', 'github.create_issue', 'Create issue', 'Create issue', '{"type":"object","properties":{"owner":{"type":"string"},"repo":{"type":"string"},"title":{"type":"string"},"body":{"type":"string"}},"required":["owner","repo","title"],"additionalProperties":false}'::jsonb, array[]::text[], false, false, false, true, true),
  ('nap_connector_ffa836e7ff08311e', 'list_channels', 'slack.list_channels', 'List channels', 'List channels', '{"type":"object","properties":{"limit":{"type":"integer","minimum":1,"maximum":100}},"required":[],"additionalProperties":false}'::jsonb, array['channels:read']::text[], true, false, true, false, false),
  ('nap_connector_ffa836e7ff08311e', 'post_message', 'slack.post_message', 'Post message', 'Post message', '{"type":"object","properties":{"channel":{"type":"string"},"text":{"type":"string"}},"required":["channel","text"],"additionalProperties":false}'::jsonb, array['chat:write']::text[], false, false, false, true, true),
  ('nap_connector_f165194a7f14f959', 'list_files', 'google-drive.list_files', 'List Drive files', 'List Drive files', '{"type":"object","properties":{"q":{"type":"string"},"pageSize":{"type":"integer","minimum":1,"maximum":100}},"required":[],"additionalProperties":false}'::jsonb, array['https://www.googleapis.com/auth/drive.metadata.readonly']::text[], true, false, true, false, false),
  ('nap_connector_f165194a7f14f959', 'create_folder', 'google-drive.create_folder', 'Create Drive folder', 'Create Drive folder', '{"type":"object","properties":{"name":{"type":"string"}},"required":["name"],"additionalProperties":false}'::jsonb, array['https://www.googleapis.com/auth/drive.file']::text[], false, false, false, true, true),
  ('nap_connector_a243179642ad160b', 'get_file', 'figma.get_file', 'Get Figma file', 'Get Figma file', '{"type":"object","properties":{"file_key":{"type":"string"}},"required":["file_key"],"additionalProperties":false}'::jsonb, array['file_content:read']::text[], true, false, true, false, false),
  ('nap_connector_a243179642ad160b', 'post_comment', 'figma.post_comment', 'Post Figma comment', 'Post Figma comment', '{"type":"object","properties":{"file_key":{"type":"string"},"message":{"type":"string"}},"required":["file_key","message"],"additionalProperties":false}'::jsonb, array['file_comments:write']::text[], false, false, false, true, true),
  ('nap_connector_16ddcd84f5467cfb', 'list_issues', 'linear.list_issues', 'List Linear issues', 'List Linear issues', '{"type":"object","properties":{"first":{"type":"integer","minimum":1,"maximum":100}},"required":[],"additionalProperties":false}'::jsonb, array['read']::text[], true, false, false, false, true),
  ('nap_connector_16ddcd84f5467cfb', 'create_issue', 'linear.create_issue', 'Create Linear issue', 'Create Linear issue', '{"type":"object","properties":{"teamId":{"type":"string"},"title":{"type":"string"},"description":{"type":"string"}},"required":["teamId","title"],"additionalProperties":false}'::jsonb, array['issues:create']::text[], false, false, false, true, true),
  ('nap_connector_d7dc648ac74a9c54', 'search', 'notion.search', 'Search Notion', 'Search Notion', '{"type":"object","properties":{"query":{"type":"string"}},"required":[],"additionalProperties":false}'::jsonb, array[]::text[], true, false, false, false, true),
  ('nap_connector_d7dc648ac74a9c54', 'create_page', 'notion.create_page', 'Create Notion page', 'Create Notion page', '{"type":"object","properties":{"parent":{"type":"string"},"title":{"type":"string"}},"required":["parent","title"],"additionalProperties":false}'::jsonb, array[]::text[], false, false, false, true, true),
  ('nap_connector_9c732bfbb5c27970', 'list_customers', 'stripe.list_customers', 'List Stripe customers', 'List Stripe customers', '{"type":"object","properties":{"limit":{"type":"integer","minimum":1,"maximum":100}},"required":[],"additionalProperties":false}'::jsonb, array[]::text[], true, false, true, false, false),
  ('nap_connector_9c732bfbb5c27970', 'create_customer', 'stripe.create_customer', 'Create Stripe customer', 'Create Stripe customer', '{"type":"object","properties":{"email":{"type":"string"},"name":{"type":"string"}},"required":["email"],"additionalProperties":false}'::jsonb, array[]::text[], false, false, false, true, true),
  ('nap_connector_b67f1c64a461c9a4', 'list_projects', 'supabase.list_projects', 'List Supabase projects', 'List Supabase projects', '{"type":"object","properties":{},"required":[],"additionalProperties":false}'::jsonb, array[]::text[], true, false, true, false, false),
  ('nap_connector_b67f1c64a461c9a4', 'create_project', 'supabase.create_project', 'Create Supabase project', 'Create Supabase project', '{"type":"object","properties":{"name":{"type":"string"},"organization_id":{"type":"string"},"region":{"type":"string"},"plan":{"type":"string"},"db_pass":{"type":"string"}},"required":["name","organization_id","region","plan","db_pass"],"additionalProperties":false}'::jsonb, array[]::text[], false, false, false, true, true),
  ('nap_connector_15bec18756299e32', 'list_projects', 'vercel.list_projects', 'List Vercel projects', 'List Vercel projects', '{"type":"object","properties":{"limit":{"type":"integer","minimum":1,"maximum":100}},"required":[],"additionalProperties":false}'::jsonb, array[]::text[], true, false, true, false, false),
  ('nap_connector_15bec18756299e32', 'create_deployment', 'vercel.create_deployment', 'Create Vercel deployment', 'Create Vercel deployment', '{"type":"object","properties":{"name":{"type":"string"},"gitSource":{"type":"object"}},"required":["name","gitSource"],"additionalProperties":false}'::jsonb, array[]::text[], false, false, false, true, true)
) as seed(connector_key, tool_name, adapter_key, title, description, input_schema, required_scopes, read_only, destructive, idempotent, externally_visible, requires_confirmation)
join public.connector_definitions definition on definition.connector_key = seed.connector_key
on conflict (connector_id, tool_name) do update set
  adapter_key = excluded.adapter_key,
  title = excluded.title,
  description = excluded.description,
  input_schema = excluded.input_schema,
  required_scopes = excluded.required_scopes,
  read_only = excluded.read_only,
  destructive = excluded.destructive,
  idempotent = excluded.idempotent,
  externally_visible = excluded.externally_visible,
  requires_confirmation = excluded.requires_confirmation,
  status = 'pending',
  updated_at = now();
