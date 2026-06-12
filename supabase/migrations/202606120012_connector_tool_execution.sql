alter table public.connector_tools
  add column if not exists adapter_key text,
  add column if not exists required_scopes text[] not null default '{}';

alter table public.connector_tools
  drop constraint if exists connector_tool_adapter_check;
alter table public.connector_tools
  add constraint connector_tool_adapter_check check (
    status <> 'active'
    or adapter_key ~ '^[a-z][a-z0-9-]{1,63}\.[a-z][a-z0-9_]{1,127}$'
  );

create index if not exists connector_tools_adapter_idx
  on public.connector_tools (adapter_key)
  where status = 'active';
