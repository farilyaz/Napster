-- Convenience helper for operators granting individual hosted access by email.

create or replace function public.grant_manual_access_for_email(
  target_email text,
  target_budget_cents numeric default 0,
  target_period_start timestamptz default now(),
  target_period_end timestamptz default null,
  target_granted_by uuid default null,
  target_notes text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  target_profile_id uuid;
begin
  select id
    into target_profile_id
    from public.profiles
    where lower(email) = lower(target_email)
    order by created_at desc
    limit 1;

  if target_profile_id is null then
    raise exception 'profile_not_found' using errcode = 'P0001';
  end if;

  return public.grant_manual_access(
    target_account_kind := 'individual',
    target_profile_id := target_profile_id,
    target_budget_cents := target_budget_cents,
    target_period_start := target_period_start,
    target_period_end := target_period_end,
    target_granted_by := target_granted_by,
    target_notes := target_notes
  );
end;
$$;
