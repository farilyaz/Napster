alter table public.billing_user_wallets
  add column if not exists signup_bonus_granted boolean not null default false;

create or replace function public.grant_signup_bonus_tokens(
  p_user_id uuid,
  p_bonus_tokens bigint
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_bonus_tokens <= 0 then
    insert into public.billing_user_wallets (user_id)
    values (p_user_id)
    on conflict (user_id) do nothing;
    return;
  end if;

  insert into public.billing_user_wallets (
    user_id,
    balance_tokens,
    lifetime_credited_tokens,
    signup_bonus_granted
  )
  values (p_user_id, p_bonus_tokens, p_bonus_tokens, true)
  on conflict (user_id) do update
  set balance_tokens = case
      when public.billing_user_wallets.signup_bonus_granted then public.billing_user_wallets.balance_tokens
      else public.billing_user_wallets.balance_tokens + p_bonus_tokens
    end,
    lifetime_credited_tokens = case
      when public.billing_user_wallets.signup_bonus_granted then public.billing_user_wallets.lifetime_credited_tokens
      else public.billing_user_wallets.lifetime_credited_tokens + p_bonus_tokens
    end,
    signup_bonus_granted = true,
    updated_at = now()
  where public.billing_user_wallets.signup_bonus_granted = false;

  insert into public.billing_token_ledger (
    user_id,
    direction,
    reason,
    tokens,
    metadata
  )
  select p_user_id, 'credit', 'admin_adjustment', p_bonus_tokens, jsonb_build_object('type', 'signup_bonus')
  where exists (
    select 1
    from public.billing_user_wallets
    where user_id = p_user_id
      and signup_bonus_granted = true
      and lifetime_credited_tokens >= p_bonus_tokens
  )
  and not exists (
    select 1
    from public.billing_token_ledger
    where user_id = p_user_id
      and direction = 'credit'
      and reason = 'admin_adjustment'
      and metadata ->> 'type' = 'signup_bonus'
  );
end;
$$;

create or replace function public.consume_user_tokens(
  p_user_id uuid,
  p_tokens bigint,
  p_model text default null,
  p_request_id text default null
)
returns table(balance_tokens bigint)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_balance bigint;
begin
  if p_tokens <= 0 then
    raise exception 'token amount must be positive';
  end if;

  update public.billing_user_wallets
  set balance_tokens = balance_tokens - p_tokens,
      lifetime_debited_tokens = lifetime_debited_tokens + p_tokens,
      updated_at = now()
  where user_id = p_user_id
    and balance_tokens >= p_tokens
  returning public.billing_user_wallets.balance_tokens into v_balance;

  if not found then
    raise exception 'insufficient tokens';
  end if;

  insert into public.billing_token_ledger (
    user_id,
    direction,
    reason,
    tokens,
    metadata
  )
  values (
    p_user_id,
    'debit',
    'usage',
    p_tokens,
    jsonb_build_object(
      'model', p_model,
      'request_id', p_request_id
    )
  );

  return query select v_balance;
end;
$$;

revoke all on function public.grant_signup_bonus_tokens(uuid, bigint) from public;
grant execute on function public.grant_signup_bonus_tokens(uuid, bigint) to service_role;

revoke all on function public.consume_user_tokens(uuid, bigint, text, text) from public;
grant execute on function public.consume_user_tokens(uuid, bigint, text, text) to service_role;
