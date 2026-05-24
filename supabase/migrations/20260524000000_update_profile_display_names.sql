-- Normalize OAuth display names from providers such as GitHub, Google, and Microsoft.
-- GitHub commonly sends user_name or preferred_username instead of full_name.

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  display_name text;
  avatar text;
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

  insert into public.profiles (id, email, full_name, avatar_url, last_login_at)
  values (
    new.id,
    coalesce(new.email, ''),
    display_name,
    avatar,
    now()
  )
  on conflict (id) do update set
    email = excluded.email,
    full_name = coalesce(excluded.full_name, public.profiles.full_name),
    avatar_url = coalesce(excluded.avatar_url, public.profiles.avatar_url),
    last_login_at = now(),
    updated_at = now();

  insert into public.individual_accounts (profile_id, billing_email, display_name)
  values (
    new.id,
    coalesce(new.email, ''),
    display_name
  )
  on conflict (profile_id) do update set
    billing_email = coalesce(excluded.billing_email, public.individual_accounts.billing_email),
    display_name = coalesce(excluded.display_name, public.individual_accounts.display_name),
    updated_at = now();

  return new;
end;
$$;

with normalized_users as (
  select
    u.id,
    coalesce(u.email, '') as email,
    coalesce(
      nullif(u.raw_user_meta_data->>'full_name', ''),
      nullif(u.raw_user_meta_data->>'name', ''),
      nullif(u.raw_user_meta_data->>'display_name', ''),
      nullif(u.raw_user_meta_data->>'user_name', ''),
      nullif(u.raw_user_meta_data->>'preferred_username', ''),
      nullif(u.raw_user_meta_data->>'nickname', ''),
      nullif(u.raw_user_meta_data->>'login', ''),
      nullif(split_part(coalesce(u.email, ''), '@', 1), ''),
      'Nap user'
    ) as display_name,
    coalesce(
      nullif(u.raw_user_meta_data->>'avatar_url', ''),
      nullif(u.raw_user_meta_data->>'picture', ''),
      nullif(u.raw_user_meta_data->>'avatar', ''),
      nullif(u.raw_user_meta_data->>'image_url', '')
    ) as avatar_url
  from auth.users u
)
insert into public.profiles (id, email, full_name, avatar_url, last_login_at)
select id, email, display_name, avatar_url, now()
from normalized_users
on conflict (id) do update set
  email = excluded.email,
  full_name = coalesce(excluded.full_name, public.profiles.full_name),
  avatar_url = coalesce(excluded.avatar_url, public.profiles.avatar_url),
  last_login_at = now(),
  updated_at = now();

with normalized_users as (
  select
    u.id,
    coalesce(u.email, '') as email,
    coalesce(
      nullif(u.raw_user_meta_data->>'full_name', ''),
      nullif(u.raw_user_meta_data->>'name', ''),
      nullif(u.raw_user_meta_data->>'display_name', ''),
      nullif(u.raw_user_meta_data->>'user_name', ''),
      nullif(u.raw_user_meta_data->>'preferred_username', ''),
      nullif(u.raw_user_meta_data->>'nickname', ''),
      nullif(u.raw_user_meta_data->>'login', ''),
      nullif(split_part(coalesce(u.email, ''), '@', 1), ''),
      'Nap user'
    ) as display_name
  from auth.users u
)
insert into public.individual_accounts (profile_id, billing_email, display_name)
select id, email, display_name
from normalized_users
on conflict (profile_id) do update set
  billing_email = coalesce(excluded.billing_email, public.individual_accounts.billing_email),
  display_name = coalesce(excluded.display_name, public.individual_accounts.display_name),
  updated_at = now();
