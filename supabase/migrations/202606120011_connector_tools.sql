create table if not exists public.connector_tools (
  id uuid primary key default gen_random_uuid(),
  connector_id uuid not null references public.connector_definitions(id) on delete cascade,
  tool_name text not null,
  title text not null,
  description text not null,
  input_schema jsonb not null default '{"type":"object","properties":{}}'::jsonb,
  output_schema jsonb,
  read_only boolean not null default true,
  destructive boolean not null default false,
  idempotent boolean not null default true,
  externally_visible boolean not null default false,
  requires_confirmation boolean not null default false,
  status text not null default 'pending' check (status in ('pending', 'active', 'blocked', 'retired')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (connector_id, tool_name),
  constraint connector_tool_name_check check (tool_name ~ '^[a-z][a-z0-9_]{1,127}$'),
  constraint connector_tool_confirmation_check check (
    requires_confirmation or (not destructive and not externally_visible)
  )
);

create index if not exists connector_tools_active_idx
  on public.connector_tools (connector_id, tool_name)
  where status = 'active';

alter table public.connector_tools enable row level security;

drop policy if exists "active_connector_tools_read" on public.connector_tools;
create policy "active_connector_tools_read"
  on public.connector_tools for select
  using (
    status = 'active'
    and exists (
      select 1
      from public.connector_definitions definition
      join public.plugin_catalog plugin on plugin.id = definition.plugin_id
      where definition.id = connector_tools.connector_id
        and definition.status = 'active'
        and plugin.scope_status = 'included'
        and plugin.certification_status = 'certified'
    )
  );
