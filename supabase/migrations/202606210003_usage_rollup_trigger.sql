-- Maintain dashboard rollups independently from whichever usage-recording RPC
-- is current. The trigger updates reporting only; balances remain RPC-owned.
create or replace function public.rollup_usage_event_daily()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.usage_rollups_daily (
    account_kind, profile_id, organization_id, usage_date,
    input_tokens, output_tokens, cached_tokens, billable_tokens,
    cost_cents, action_count, security_review_count,
    uncached_input_tokens, cached_input_tokens, reasoning_output_tokens,
    exact_total_tokens, provider_cost_cents, billable_cost_cents
  ) values (
    new.account_kind, new.profile_id, new.organization_id, new.created_at::date,
    new.input_tokens, new.output_tokens, new.cached_tokens, new.billable_tokens,
    new.cost_cents, 1, case when new.security_review then 1 else 0 end,
    new.uncached_input_tokens, new.cached_input_tokens, new.reasoning_output_tokens,
    new.exact_total_tokens, new.provider_cost_cents, new.billable_cost_cents
  )
  on conflict (account_kind, account_id, usage_date) do update set
    input_tokens = usage_rollups_daily.input_tokens + excluded.input_tokens,
    output_tokens = usage_rollups_daily.output_tokens + excluded.output_tokens,
    cached_tokens = usage_rollups_daily.cached_tokens + excluded.cached_tokens,
    billable_tokens = usage_rollups_daily.billable_tokens + excluded.billable_tokens,
    cost_cents = usage_rollups_daily.cost_cents + excluded.cost_cents,
    action_count = usage_rollups_daily.action_count + 1,
    security_review_count = usage_rollups_daily.security_review_count + excluded.security_review_count,
    uncached_input_tokens = usage_rollups_daily.uncached_input_tokens + excluded.uncached_input_tokens,
    cached_input_tokens = usage_rollups_daily.cached_input_tokens + excluded.cached_input_tokens,
    reasoning_output_tokens = usage_rollups_daily.reasoning_output_tokens + excluded.reasoning_output_tokens,
    exact_total_tokens = usage_rollups_daily.exact_total_tokens + excluded.exact_total_tokens,
    provider_cost_cents = usage_rollups_daily.provider_cost_cents + excluded.provider_cost_cents,
    billable_cost_cents = usage_rollups_daily.billable_cost_cents + excluded.billable_cost_cents,
    updated_at = now();
  return new;
end;
$$;

drop trigger if exists usage_events_daily_rollup on public.usage_events;
create trigger usage_events_daily_rollup
after insert on public.usage_events
for each row execute function public.rollup_usage_event_daily();

-- Rebuild existing daily facts from the immutable event ledger.
insert into public.usage_rollups_daily (
  account_kind, profile_id, organization_id, usage_date,
  input_tokens, output_tokens, cached_tokens, billable_tokens,
  cost_cents, action_count, security_review_count,
  uncached_input_tokens, cached_input_tokens, reasoning_output_tokens,
  exact_total_tokens, provider_cost_cents, billable_cost_cents
)
select
  account_kind, profile_id, organization_id, created_at::date,
  sum(input_tokens), sum(output_tokens), sum(cached_tokens), sum(billable_tokens),
  sum(cost_cents), count(*), count(*) filter (where security_review),
  sum(uncached_input_tokens), sum(cached_input_tokens), sum(reasoning_output_tokens),
  sum(exact_total_tokens), sum(provider_cost_cents), sum(billable_cost_cents)
from public.usage_events
group by account_kind, profile_id, organization_id, created_at::date
on conflict (account_kind, account_id, usage_date) do update set
  input_tokens = excluded.input_tokens,
  output_tokens = excluded.output_tokens,
  cached_tokens = excluded.cached_tokens,
  billable_tokens = excluded.billable_tokens,
  cost_cents = excluded.cost_cents,
  action_count = excluded.action_count,
  security_review_count = excluded.security_review_count,
  uncached_input_tokens = excluded.uncached_input_tokens,
  cached_input_tokens = excluded.cached_input_tokens,
  reasoning_output_tokens = excluded.reasoning_output_tokens,
  exact_total_tokens = excluded.exact_total_tokens,
  provider_cost_cents = excluded.provider_cost_cents,
  billable_cost_cents = excluded.billable_cost_cents,
  updated_at = now();
