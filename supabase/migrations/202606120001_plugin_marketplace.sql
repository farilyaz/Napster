create table if not exists public.plugin_catalog (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  display_name text not null,
  description text,
  category text not null,
  scope_status text not null check (scope_status in ('included', 'excluded')),
  certification_status text not null default 'pending_provider_setup'
    check (certification_status in ('pending_provider_setup', 'configured', 'certified', 'blocked')),
  integration_type text not null
    check (integration_type in ('hosted_connector', 'official_mcp', 'local_skills')),
  developer_name text,
  homepage_url text,
  privacy_policy_url text,
  terms_url text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.plugin_versions (
  id uuid primary key default gen_random_uuid(),
  plugin_id uuid not null references public.plugin_catalog(id) on delete cascade,
  version text not null,
  bundle_url text not null,
  bundle_sha256 text not null check (bundle_sha256 ~ '^[a-f0-9]{64}$'),
  signature text not null,
  signature_key_id text not null,
  manifest jsonb not null,
  published_at timestamptz not null default now(),
  deprecated_at timestamptz,
  unique (plugin_id, version)
);

create index if not exists plugin_catalog_visibility_idx
  on public.plugin_catalog (scope_status, certification_status, category, display_name);

create index if not exists plugin_versions_plugin_published_idx
  on public.plugin_versions (plugin_id, published_at desc);

alter table public.plugin_catalog enable row level security;
alter table public.plugin_versions enable row level security;

drop policy if exists "certified_plugin_catalog_read" on public.plugin_catalog;
create policy "certified_plugin_catalog_read"
  on public.plugin_catalog for select
  using (scope_status = 'included' and certification_status = 'certified');

drop policy if exists "certified_plugin_versions_read" on public.plugin_versions;
create policy "certified_plugin_versions_read"
  on public.plugin_versions for select
  using (
    deprecated_at is null
    and exists (
      select 1
      from public.plugin_catalog catalog
      where catalog.id = plugin_versions.plugin_id
        and catalog.scope_status = 'included'
        and catalog.certification_status = 'certified'
    )
  );
