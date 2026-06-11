# Manual Nap Access Grants

Hosted Nap access is granted by service-role database writes, not by Razorpay checkout.

## Individual Access

Grant a profile 5 USD of monthly hosted usage:

```sql
select public.grant_manual_access_for_email(
  target_email := 'user@example.com',
  target_budget_cents := 500,
  target_period_start := now(),
  target_period_end := now() + interval '30 days',
  target_notes := 'Manual 5 USD access'
);
```

If you already have the profile ID, grant directly:

```sql
select public.grant_manual_access(
  target_account_kind := 'individual',
  target_profile_id := '00000000-0000-0000-0000-000000000000',
  target_budget_cents := 500,
  target_period_start := now(),
  target_period_end := now() + interval '30 days',
  target_notes := 'Manual 5 USD access'
);
```

## Organization Access

Grant an organization 10 seats and 500 USD of monthly hosted usage:

```sql
select public.grant_manual_access(
  target_account_kind := 'organization',
  target_organization_id := '00000000-0000-0000-0000-000000000000',
  target_budget_cents := 50000,
  target_seat_limit := 10,
  target_period_start := now(),
  target_period_end := now() + interval '30 days',
  target_notes := 'Manual enterprise access'
);
```

Organization admins can add or invite members until the active member count reaches the grant seat limit.

## Verification

After granting access:

1. Ask the user to run `nap logout && nap login`.
2. Run `supabase/manual_access_health_check.sql` with the user's email or profile ID.
3. Run `nap doctor --json`.
4. Confirm `/v1/hosted-tools/health` reports `resolver_ok: true`, `access_grant_ok: true`, and `balance_ok: true`.
5. Confirm the SQL health rows `retail_multiplier_default` and `retail_multiplier_rows` are `true`.
6. Send a small prompt through Nap and confirm a `usage_events.access_grant_id` row is written.

If the CLI shows `Nap access needs setup now`, production is missing the resolver
RPC or one of the manual-access migrations. Apply all `20260530000*_manual_*`
migrations before changing user balances.
