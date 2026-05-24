-- Canonical Nap profiles by email.
-- Supabase Auth may create one auth user per OAuth provider. The app should still
-- treat verified same-email identities as one Nap account for profiles, billing,
-- organisations, tokens, usage, CLI devices, and payments.

alter table public.profiles
  add column if not exists canonical_profile_id uuid references public.profiles(id) on delete set null;

create index if not exists profiles_canonical_profile_idx on public.profiles (canonical_profile_id);
create index if not exists profiles_lower_email_idx on public.profiles (lower(email));

create or replace function public.role_rank(role_value public.org_role)
returns int
language sql
immutable
as $$
  select case role_value::text
    when 'owner' then 5
    when 'admin' then 4
    when 'billing' then 3
    when 'member' then 2
    when 'viewer' then 1
    else 0
  end;
$$;

create or replace function public.best_org_role(left_role public.org_role, right_role public.org_role)
returns public.org_role
language sql
immutable
as $$
  select case when public.role_rank(left_role) >= public.role_rank(right_role) then left_role else right_role end;
$$;

create or replace function public.current_profile_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select p.canonical_profile_id from public.profiles p where p.id = auth.uid()),
    auth.uid()
  );
$$;

create or replace function public.merge_profile_app_data(source_profile_id uuid, target_profile_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  target_account_id uuid;
  source_account_id uuid;
  membership_record record;
  target_membership record;
  source_device record;
begin
  if source_profile_id is null or target_profile_id is null or source_profile_id = target_profile_id then
    return;
  end if;

  select id into target_account_id from public.individual_accounts where profile_id = target_profile_id;
  select id into source_account_id from public.individual_accounts where profile_id = source_profile_id;

  if target_account_id is null and source_account_id is not null then
    update public.individual_accounts set profile_id = target_profile_id, updated_at = now() where id = source_account_id;
    target_account_id := source_account_id;
  elsif target_account_id is not null and source_account_id is not null then
    update public.individual_accounts target
    set
      display_name = coalesce(target.display_name, source.display_name),
      billing_email = coalesce(target.billing_email, source.billing_email),
      plan_slug = case when target.plan_slug = 'hobby' then source.plan_slug else target.plan_slug end,
      subscription_status = case
        when target.subscription_status = 'active' then target.subscription_status
        when source.subscription_status = 'active' then source.subscription_status
        when target.subscription_status = 'trialing' then target.subscription_status
        when source.subscription_status = 'trialing' then source.subscription_status
        else target.subscription_status
      end,
      current_period_start = coalesce(target.current_period_start, source.current_period_start),
      current_period_end = greatest(target.current_period_end, source.current_period_end),
      next_billing_at = greatest(target.next_billing_at, source.next_billing_at),
      included_tokens = target.included_tokens + source.included_tokens,
      purchased_tokens = target.purchased_tokens + source.purchased_tokens,
      used_tokens = target.used_tokens + source.used_tokens,
      monthly_action_limit = greatest(target.monthly_action_limit, source.monthly_action_limit),
      metadata = coalesce(target.metadata, '{}'::jsonb) || coalesce(source.metadata, '{}'::jsonb),
      updated_at = now()
    from public.individual_accounts source
    where target.id = target_account_id and source.id = source_account_id;

    update public.organization_members set individual_account_id = target_account_id where individual_account_id = source_account_id;
    delete from public.individual_accounts where id = source_account_id;
  end if;

  update public.organizations set admin_profile_id = target_profile_id, updated_at = now() where admin_profile_id = source_profile_id;
  update public.organization_members set invited_by = target_profile_id, updated_at = now() where invited_by = source_profile_id;
  update public.organization_invitations set invited_by = target_profile_id, updated_at = now() where invited_by = source_profile_id;
  update public.organization_invitations set profile_id = target_profile_id, updated_at = now() where profile_id = source_profile_id;
  update public.audit_logs set actor_profile_id = target_profile_id where actor_profile_id = source_profile_id;

  for membership_record in
    select * from public.organization_members where profile_id = source_profile_id
  loop
    select * into target_membership
    from public.organization_members
    where organization_id = membership_record.organization_id
      and profile_id = target_profile_id;

    if found then
      update public.organization_members
      set
        role = public.best_org_role(target_membership.role, membership_record.role),
        is_active = target_membership.is_active or membership_record.is_active,
        joined_at = coalesce(least(target_membership.joined_at, membership_record.joined_at), target_membership.joined_at, membership_record.joined_at),
        invited_at = coalesce(least(target_membership.invited_at, membership_record.invited_at), target_membership.invited_at, membership_record.invited_at),
        individual_account_id = coalesce(target_membership.individual_account_id, target_account_id),
        metadata = coalesce(target_membership.metadata, '{}'::jsonb) || coalesce(membership_record.metadata, '{}'::jsonb),
        updated_at = now()
      where id = target_membership.id;

      delete from public.organization_members where id = membership_record.id;
    else
      update public.organization_members
      set profile_id = target_profile_id,
          individual_account_id = coalesce(individual_account_id, target_account_id),
          updated_at = now()
      where id = membership_record.id;
    end if;
  end loop;

  update public.subscriptions set profile_id = target_profile_id, updated_at = now() where profile_id = source_profile_id;
  update public.billing_periods set profile_id = target_profile_id, updated_at = now() where profile_id = source_profile_id;
  update public.payments set profile_id = target_profile_id, updated_at = now() where profile_id = source_profile_id;
  update public.token_ledger set profile_id = target_profile_id where profile_id = source_profile_id;
  update public.projects set profile_id = target_profile_id, updated_at = now() where profile_id = source_profile_id;
  update public.cli_sessions set profile_id = target_profile_id where profile_id = source_profile_id;
  update public.usage_events set profile_id = target_profile_id where profile_id = source_profile_id;
  update public.agent_runs set profile_id = target_profile_id, updated_at = now() where profile_id = source_profile_id;

  for source_device in
    select * from public.cli_devices where profile_id = source_profile_id
  loop
    if exists (
      select 1 from public.cli_devices
      where profile_id = target_profile_id
        and machine_fingerprint_hash = source_device.machine_fingerprint_hash
    ) then
      delete from public.cli_devices where id = source_device.id;
    else
      update public.cli_devices set profile_id = target_profile_id, updated_at = now() where id = source_device.id;
    end if;
  end loop;

  update public.usage_rollups_daily target
  set
    input_tokens = target.input_tokens + source.input_tokens,
    output_tokens = target.output_tokens + source.output_tokens,
    cached_tokens = target.cached_tokens + source.cached_tokens,
    billable_tokens = target.billable_tokens + source.billable_tokens,
    cost_cents = target.cost_cents + source.cost_cents,
    action_count = target.action_count + source.action_count,
    security_review_count = target.security_review_count + source.security_review_count,
    metadata = coalesce(target.metadata, '{}'::jsonb) || coalesce(source.metadata, '{}'::jsonb),
    updated_at = now()
  from public.usage_rollups_daily source
  where source.profile_id = source_profile_id
    and source.account_kind = 'individual'
    and target.profile_id = target_profile_id
    and target.account_kind = 'individual'
    and target.usage_date = source.usage_date;

  delete from public.usage_rollups_daily source
  where source.profile_id = source_profile_id
    and source.account_kind = 'individual'
    and exists (
      select 1 from public.usage_rollups_daily target
      where target.profile_id = target_profile_id
        and target.account_kind = 'individual'
        and target.usage_date = source.usage_date
    );

  update public.usage_rollups_daily set profile_id = target_profile_id, updated_at = now() where profile_id = source_profile_id;

  update public.profiles target
  set
    email = coalesce(nullif(target.email, ''), source.email),
    full_name = coalesce(target.full_name, source.full_name),
    avatar_url = coalesce(target.avatar_url, source.avatar_url),
    default_account_kind = coalesce(target.default_account_kind, source.default_account_kind),
    default_organization_id = coalesce(target.default_organization_id, source.default_organization_id),
    timezone = coalesce(target.timezone, source.timezone),
    country = coalesce(target.country, source.country),
    metadata = coalesce(target.metadata, '{}'::jsonb) || coalesce(source.metadata, '{}'::jsonb),
    last_login_at = greatest(target.last_login_at, source.last_login_at),
    updated_at = now()
  from public.profiles source
  where target.id = target_profile_id and source.id = source_profile_id;

  update public.profiles set canonical_profile_id = target_profile_id, updated_at = now() where id = source_profile_id;
end;
$$;

create or replace function public.merge_profiles_for_email(login_profile_id uuid, raw_email text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  normalized_email text;
  canonical_id uuid;
  source_record record;
begin
  normalized_email := lower(trim(coalesce(raw_email, '')));

  if login_profile_id is null then
    return null;
  end if;

  if normalized_email = '' then
    update public.profiles
    set canonical_profile_id = login_profile_id,
        updated_at = now()
    where id = login_profile_id and canonical_profile_id is null;
    return login_profile_id;
  end if;

  select p.id into canonical_id
  from public.profiles p
  where lower(p.email) = normalized_email
  order by
    case when p.canonical_profile_id = p.id then 0 else 1 end,
    p.created_at asc,
    p.id asc
  limit 1;

  canonical_id := coalesce(canonical_id, login_profile_id);

  update public.profiles
  set canonical_profile_id = canonical_id,
      email = normalized_email,
      updated_at = now()
  where lower(email) = normalized_email;

  update public.profiles
  set canonical_profile_id = canonical_id,
      email = normalized_email,
      updated_at = now()
  where id = login_profile_id;

  for source_record in
    select id from public.profiles
    where lower(email) = normalized_email
      and id <> canonical_id
  loop
    perform public.merge_profile_app_data(source_record.id, canonical_id);
  end loop;

  return canonical_id;
end;
$$;

with canonical as (
  select
    p.id,
    first_value(p.id) over (partition by lower(p.email) order by p.created_at asc, p.id asc) as canonical_id
  from public.profiles p
  where coalesce(trim(p.email), '') <> ''
)
update public.profiles p
set canonical_profile_id = canonical.canonical_id,
    updated_at = now()
from canonical
where p.id = canonical.id;

update public.profiles
set canonical_profile_id = id,
    updated_at = now()
where canonical_profile_id is null;

do $$
declare
  duplicate_record record;
begin
  for duplicate_record in
    select id, canonical_profile_id
    from public.profiles
    where canonical_profile_id is not null
      and id <> canonical_profile_id
  loop
    perform public.merge_profile_app_data(duplicate_record.id, duplicate_record.canonical_profile_id);
  end loop;
end $$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  display_name text;
  avatar text;
  canonical_id uuid;
begin
  display_name := coalesce(
    nullif(new.raw_user_meta_data->>'full_name', ''),
    nullif(new.raw_user_meta_data->>'name', ''),
    nullif(new.raw_user_meta_data->>'display_name', ''),
    nullif(new.raw_user_meta_data->>'user_name', ''),
    nullif(new.raw_user_meta_data->>'preferred_username', ''),
    nullif(new.raw_user_meta_data->>'nickname', ''),
    nullif(new.raw_user_meta_data->>'login', ''),
    nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
    'Nap user'
  );

  avatar := coalesce(
    nullif(new.raw_user_meta_data->>'avatar_url', ''),
    nullif(new.raw_user_meta_data->>'picture', ''),
    nullif(new.raw_user_meta_data->>'avatar', ''),
    nullif(new.raw_user_meta_data->>'image_url', '')
  );

  select p.id into canonical_id
  from public.profiles p
  where lower(p.email) = lower(coalesce(new.email, ''))
  order by case when p.canonical_profile_id = p.id then 0 else 1 end, p.created_at asc, p.id asc
  limit 1;

  canonical_id := coalesce(canonical_id, new.id);

  insert into public.profiles (id, email, full_name, avatar_url, canonical_profile_id, last_login_at)
  values (new.id, lower(coalesce(new.email, '')), display_name, avatar, canonical_id, now())
  on conflict (id) do update set
    email = excluded.email,
    full_name = coalesce(excluded.full_name, public.profiles.full_name),
    avatar_url = coalesce(excluded.avatar_url, public.profiles.avatar_url),
    canonical_profile_id = coalesce(public.profiles.canonical_profile_id, excluded.canonical_profile_id),
    last_login_at = now(),
    updated_at = now();

  perform public.merge_profiles_for_email(new.id, new.email);

  insert into public.individual_accounts (profile_id, billing_email, display_name)
  values (canonical_id, lower(coalesce(new.email, '')), display_name)
  on conflict (profile_id) do update set
    billing_email = coalesce(excluded.billing_email, public.individual_accounts.billing_email),
    display_name = coalesce(excluded.display_name, public.individual_accounts.display_name),
    updated_at = now();

  return new;
end;
$$;

create or replace function public.is_org_member(org_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.organization_members m
    where m.organization_id = org_id
      and m.profile_id = public.current_profile_id()
      and m.is_active = true
  );
$$;

create or replace function public.is_org_admin(org_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.organization_members m
    where m.organization_id = org_id
      and m.profile_id = public.current_profile_id()
      and m.is_active = true
      and m.role in ('owner', 'admin', 'billing')
  ) or exists (
    select 1 from public.organizations o
    where o.id = org_id
      and o.admin_profile_id = public.current_profile_id()
  );
$$;

-- RLS policies now use the canonical Nap profile instead of raw auth.uid().
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles for select using (id = auth.uid() or id = public.current_profile_id());

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles for update using (id = auth.uid() or id = public.current_profile_id()) with check (id = auth.uid() or id = public.current_profile_id());

drop policy if exists "individual_accounts_select_own" on public.individual_accounts;
create policy "individual_accounts_select_own" on public.individual_accounts for select using (profile_id = public.current_profile_id());

drop policy if exists "individual_accounts_update_own" on public.individual_accounts;
create policy "individual_accounts_update_own" on public.individual_accounts for update using (profile_id = public.current_profile_id()) with check (profile_id = public.current_profile_id());

drop policy if exists "organizations_select_member" on public.organizations;
create policy "organizations_select_member" on public.organizations for select using (public.is_org_member(id) or admin_profile_id = public.current_profile_id());

drop policy if exists "organizations_insert_auth" on public.organizations;
create policy "organizations_insert_auth" on public.organizations for insert with check (admin_profile_id = public.current_profile_id());

drop policy if exists "subscriptions_select_owner" on public.subscriptions;
create policy "subscriptions_select_owner" on public.subscriptions for select using (
  profile_id = public.current_profile_id() or (organization_id is not null and public.is_org_member(organization_id))
);

drop policy if exists "billing_periods_select_owner" on public.billing_periods;
create policy "billing_periods_select_owner" on public.billing_periods for select using (
  profile_id = public.current_profile_id() or (organization_id is not null and public.is_org_member(organization_id))
);

drop policy if exists "payments_select_owner" on public.payments;
create policy "payments_select_owner" on public.payments for select using (
  profile_id = public.current_profile_id() or (organization_id is not null and public.is_org_admin(organization_id))
);

drop policy if exists "token_ledger_select_owner" on public.token_ledger;
create policy "token_ledger_select_owner" on public.token_ledger for select using (
  profile_id = public.current_profile_id() or (organization_id is not null and public.is_org_member(organization_id))
);

drop policy if exists "projects_select_owner" on public.projects;
create policy "projects_select_owner" on public.projects for select using (
  profile_id = public.current_profile_id() or (organization_id is not null and public.is_org_member(organization_id))
);

drop policy if exists "projects_insert_owner" on public.projects;
create policy "projects_insert_owner" on public.projects for insert with check (
  profile_id = public.current_profile_id() or (organization_id is not null and public.is_org_member(organization_id))
);

drop policy if exists "projects_update_owner" on public.projects;
create policy "projects_update_owner" on public.projects for update using (
  profile_id = public.current_profile_id() or (organization_id is not null and public.is_org_member(organization_id))
) with check (
  profile_id = public.current_profile_id() or (organization_id is not null and public.is_org_member(organization_id))
);

drop policy if exists "cli_devices_select_own" on public.cli_devices;
create policy "cli_devices_select_own" on public.cli_devices for select using (profile_id = public.current_profile_id());

drop policy if exists "cli_devices_insert_own" on public.cli_devices;
create policy "cli_devices_insert_own" on public.cli_devices for insert with check (profile_id = public.current_profile_id());

drop policy if exists "cli_devices_update_own" on public.cli_devices;
create policy "cli_devices_update_own" on public.cli_devices for update using (profile_id = public.current_profile_id()) with check (profile_id = public.current_profile_id());

drop policy if exists "cli_sessions_select_own" on public.cli_sessions;
create policy "cli_sessions_select_own" on public.cli_sessions for select using (
  profile_id = public.current_profile_id() or (organization_id is not null and public.is_org_member(organization_id))
);

drop policy if exists "cli_sessions_insert_own" on public.cli_sessions;
create policy "cli_sessions_insert_own" on public.cli_sessions for insert with check (
  profile_id = public.current_profile_id() or (organization_id is not null and public.is_org_member(organization_id))
);

drop policy if exists "cli_sessions_update_own" on public.cli_sessions;
create policy "cli_sessions_update_own" on public.cli_sessions for update using (
  profile_id = public.current_profile_id() or (organization_id is not null and public.is_org_member(organization_id))
) with check (
  profile_id = public.current_profile_id() or (organization_id is not null and public.is_org_member(organization_id))
);

drop policy if exists "usage_events_select_owner" on public.usage_events;
create policy "usage_events_select_owner" on public.usage_events for select using (
  profile_id = public.current_profile_id() or (organization_id is not null and public.is_org_member(organization_id))
);

drop policy if exists "usage_events_insert_owner" on public.usage_events;
create policy "usage_events_insert_owner" on public.usage_events for insert with check (
  profile_id = public.current_profile_id() or (organization_id is not null and public.is_org_member(organization_id))
);

drop policy if exists "agent_runs_select_owner" on public.agent_runs;
create policy "agent_runs_select_owner" on public.agent_runs for select using (
  profile_id = public.current_profile_id() or (organization_id is not null and public.is_org_member(organization_id))
);

drop policy if exists "agent_runs_insert_owner" on public.agent_runs;
create policy "agent_runs_insert_owner" on public.agent_runs for insert with check (
  profile_id = public.current_profile_id() or (organization_id is not null and public.is_org_member(organization_id))
);

drop policy if exists "agent_runs_update_owner" on public.agent_runs;
create policy "agent_runs_update_owner" on public.agent_runs for update using (
  profile_id = public.current_profile_id() or (organization_id is not null and public.is_org_member(organization_id))
) with check (
  profile_id = public.current_profile_id() or (organization_id is not null and public.is_org_member(organization_id))
);

drop policy if exists "usage_rollups_select_owner" on public.usage_rollups_daily;
create policy "usage_rollups_select_owner" on public.usage_rollups_daily for select using (
  profile_id = public.current_profile_id() or (organization_id is not null and public.is_org_member(organization_id))
);

drop policy if exists "audit_logs_select_org_admin" on public.audit_logs;
create policy "audit_logs_select_org_admin" on public.audit_logs for select using (
  actor_profile_id = public.current_profile_id() or (organization_id is not null and public.is_org_admin(organization_id))
);

-- Keep invitation visibility aligned with canonical profiles.
drop policy if exists "organization_invitations_select_related" on public.organization_invitations;
create policy "organization_invitations_select_related" on public.organization_invitations
for select using (
  public.is_org_admin(organization_id)
  or lower(email) = lower(coalesce(auth.jwt()->>'email', ''))
  or profile_id = auth.uid()
  or profile_id = public.current_profile_id()
);

drop policy if exists "organization_invitations_update_related" on public.organization_invitations;
create policy "organization_invitations_update_related" on public.organization_invitations
for update using (
  public.is_org_admin(organization_id)
  or lower(email) = lower(coalesce(auth.jwt()->>'email', ''))
  or profile_id = auth.uid()
  or profile_id = public.current_profile_id()
) with check (
  public.is_org_admin(organization_id)
  or lower(email) = lower(coalesce(auth.jwt()->>'email', ''))
  or profile_id = auth.uid()
  or profile_id = public.current_profile_id()
);
