-- One-off Supabase admin script: add a $5 manual credit to pba.avhad@gmail.com.
--
-- What this does:
-- - Finds the canonical Nap profile for the email.
-- - Adds 40,000 purchased tokens to the individual account.
-- - Records a captured manual_credit payment for $5 USD.
-- - Writes a token_ledger adjustment and audit_log entry.
--
-- Safety:
-- - Idempotent via manual_credit_key, so rerunning the script will not double-credit.
-- - Run from the Supabase SQL editor with an admin/service-role context.

begin;

do $$
declare
  target_email text := 'pba.avhad@gmail.com';
  credit_amount_cents int := 500;
  credit_currency text := 'USD';
  credit_tokens bigint := 40000;
  manual_credit_key text := 'manual_credit_2026_05_29_pba_avhad_5_usd';
  target_profile_id uuid;
  target_account_id uuid;
  manual_payment_id uuid;
  new_balance bigint;
  now_ts timestamptz := now();
begin
  if exists (
    select 1
    from public.payments
    where metadata->>'manual_credit_key' = manual_credit_key
  ) then
    raise notice 'Manual credit % has already been applied. Skipping.', manual_credit_key;
    return;
  end if;

  select coalesce(p.canonical_profile_id, p.id)
  into target_profile_id
  from public.profiles p
  where lower(p.email) = lower(target_email)
  order by
    case when p.canonical_profile_id = p.id then 0 else 1 end,
    p.created_at asc,
    p.id asc
  limit 1;

  if target_profile_id is null then
    raise exception 'No public.profiles row found for %. Ask the user to log in once, then rerun this script.', target_email;
  end if;

  insert into public.individual_accounts (
    profile_id,
    billing_email,
    purchased_tokens,
    metadata,
    updated_at
  ) values (
    target_profile_id,
    target_email,
    credit_tokens,
    jsonb_build_object(
      'last_manual_credit_key', manual_credit_key,
      'last_manual_credit_amount_cents', credit_amount_cents,
      'last_manual_credit_currency', credit_currency,
      'last_manual_credit_tokens', credit_tokens,
      'last_manual_credit_at', now_ts
    ),
    now_ts
  )
  on conflict (profile_id) do update set
    billing_email = coalesce(public.individual_accounts.billing_email, excluded.billing_email),
    purchased_tokens = public.individual_accounts.purchased_tokens + credit_tokens,
    metadata = public.individual_accounts.metadata || excluded.metadata,
    updated_at = now_ts
  returning id, remaining_tokens into target_account_id, new_balance;

  insert into public.payments (
    account_kind,
    profile_id,
    status,
    provider,
    amount_cents,
    currency,
    seats,
    paid_at,
    raw_payload,
    metadata,
    created_at,
    updated_at
  ) values (
    'individual',
    target_profile_id,
    'captured',
    'manual_credit',
    credit_amount_cents,
    credit_currency,
    1,
    now_ts,
    jsonb_build_object(
      'source', 'supabase_sql_editor',
      'reason', 'manual_account_credit'
    ),
    jsonb_build_object(
      'manual_credit_key', manual_credit_key,
      'email', target_email,
      'credit_tokens', credit_tokens,
      'note', 'Manual $5 USD account credit'
    ),
    now_ts,
    now_ts
  )
  returning id into manual_payment_id;

  insert into public.token_ledger (
    account_kind,
    profile_id,
    payment_id,
    reason,
    tokens_delta,
    balance_after,
    description,
    metadata,
    created_at
  ) values (
    'individual',
    target_profile_id,
    manual_payment_id,
    'adjustment',
    credit_tokens,
    new_balance,
    'Manual $5 USD account credit',
    jsonb_build_object(
      'manual_credit_key', manual_credit_key,
      'amount_cents', credit_amount_cents,
      'currency', credit_currency,
      'individual_account_id', target_account_id
    ),
    now_ts
  );

  insert into public.audit_logs (
    actor_profile_id,
    action,
    target_table,
    target_id,
    metadata,
    created_at
  ) values (
    target_profile_id,
    'manual_credit_applied',
    'individual_accounts',
    target_account_id,
    jsonb_build_object(
      'manual_credit_key', manual_credit_key,
      'email', target_email,
      'amount_cents', credit_amount_cents,
      'currency', credit_currency,
      'tokens_delta', credit_tokens,
      'payment_id', manual_payment_id
    ),
    now_ts
  );

  raise notice 'Applied % % manual credit (% tokens) to % with new token balance %.',
    credit_currency,
    credit_amount_cents,
    credit_tokens,
    target_email,
    new_balance;
end $$;

commit;
