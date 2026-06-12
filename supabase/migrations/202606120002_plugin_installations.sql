create table if not exists public.plugin_installations (
  id uuid primary key default gen_random_uuid(),
  plugin_id uuid not null references public.plugin_catalog(id) on delete restrict,
  plugin_version_id uuid not null references public.plugin_versions(id) on delete restrict,
  profile_id uuid references public.profiles(id) on delete cascade,
  organization_id uuid references public.organizations(id) on delete cascade,
  enabled boolean not null default true,
  installed_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  uninstalled_at timestamptz,
  constraint plugin_installation_owner_check check (
    (profile_id is not null and organization_id is null)
    or (profile_id is null and organization_id is not null)
  )
);

create unique index if not exists plugin_installations_profile_active_idx
  on public.plugin_installations (profile_id, plugin_id)
  where profile_id is not null and uninstalled_at is null;

create unique index if not exists plugin_installations_org_active_idx
  on public.plugin_installations (organization_id, plugin_id)
  where organization_id is not null and uninstalled_at is null;

alter table public.plugin_installations enable row level security;

drop policy if exists "plugin_installations_read_owner" on public.plugin_installations;
create policy "plugin_installations_read_owner"
  on public.plugin_installations for select
  using (
    profile_id = auth.uid()
    or exists (
      select 1
      from public.organization_members member
      where member.organization_id = plugin_installations.organization_id
        and member.profile_id = auth.uid()
    )
  );

drop policy if exists "plugin_installations_write_owner" on public.plugin_installations;
create policy "plugin_installations_write_owner"
  on public.plugin_installations for all
  using (
    profile_id = auth.uid()
    or exists (
      select 1
      from public.organization_members member
      where member.organization_id = plugin_installations.organization_id
        and member.profile_id = auth.uid()
        and member.role in ('owner', 'admin')
    )
  )
  with check (
    profile_id = auth.uid()
    or exists (
      select 1
      from public.organization_members member
      where member.organization_id = plugin_installations.organization_id
        and member.profile_id = auth.uid()
        and member.role in ('owner', 'admin')
    )
  );
