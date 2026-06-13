-- MCP arguments and operation logs must never carry provider secrets.
update public.connector_tools
set status = 'retired', updated_at = now()
where adapter_key = 'supabase.create_project';
