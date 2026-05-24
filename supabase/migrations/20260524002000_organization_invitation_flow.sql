-- Organisation workspace polish: logos, invite acceptance, and viewer roles.

alter type public.org_role add value if not exists 'viewer';

alter table public.organizations
  add column if not exists logo_url text;

create table if not exists public.organization_invitations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  email text not null,
  profile_id uuid references public.profiles(id) on delete cascade,
  invited_by uuid references public.profiles(id) on delete set null,
  role public.org_role not null default 'member',
  status text not null default 'pending' check (status in ('pending', 'accepted', 'revoked', 'expired')),
  token text not null unique default replace(gen_random_uuid()::text, '-', ''),
  expires_at timestamptz not null default (now() + interval '14 days'),
  accepted_at timestamptz,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists organization_invitations_pending_email_idx
  on public.organization_invitations (organization_id, lower(email))
  where status = 'pending';

create index if not exists organization_invitations_profile_idx on public.organization_invitations (profile_id);
create index if not exists organization_invitations_email_idx on public.organization_invitations (lower(email));
create index if not exists organization_invitations_org_idx on public.organization_invitations (organization_id);

alter table public.organization_invitations enable row level security;

drop policy if exists "organization_invitations_select_related" on public.organization_invitations;
create policy "organization_invitations_select_related" on public.organization_invitations
for select using (
  public.is_org_admin(organization_id)
  or lower(email) = lower(coalesce(auth.jwt()->>'email', ''))
  or profile_id = auth.uid()
);

drop policy if exists "organization_invitations_insert_admin" on public.organization_invitations;
create policy "organization_invitations_insert_admin" on public.organization_invitations
for insert with check (public.is_org_admin(organization_id));

drop policy if exists "organization_invitations_update_related" on public.organization_invitations;
create policy "organization_invitations_update_related" on public.organization_invitations
for update using (
  public.is_org_admin(organization_id)
  or lower(email) = lower(coalesce(auth.jwt()->>'email', ''))
  or profile_id = auth.uid()
) with check (
  public.is_org_admin(organization_id)
  or lower(email) = lower(coalesce(auth.jwt()->>'email', ''))
  or profile_id = auth.uid()
);
