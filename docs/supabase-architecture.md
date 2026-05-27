# Nap Supabase architecture

This schema is designed for Nap as an AI CLI product with website login, CLI authentication later, individual accounts, organization accounts, usage metering, token accounting, subscriptions, and Razorpay payment tracking.

## Account model

- `profiles` is the auth-facing user profile and maps one-to-one with `auth.users`.
- `individual_accounts` stores personal billing, token balances, usage totals, billing dates, and plan state for a single person.
- `organizations` stores team/company billing state: org name, admin account, price per seat, seat count, billing date, tokens, plan, and usage totals.
- `organization_members` links individual users into organizations with roles, seats, and optional per-seat pricing.

This keeps individual users separate from organizations while still allowing the same person to belong to one or more orgs.

## Billing and payments

- `plans` defines Testing, Pro, Ultra, and Enterprise plan metadata.
- `subscriptions` stores active or pending subscription records for either an individual or an organization.
- `billing_periods` stores monthly billing windows, amount due, amount paid, included tokens, and usage totals.
- `payments` stores Razorpay order/payment IDs, status, amount, currency, signature, raw payload, and links back to the user/org/subscription.
- `webhook_events` stores raw Razorpay webhook events idempotently for auditability.

For a paid website subscription, the app should require login, create a Razorpay order from the server using the public plan price, insert a `payments` row with status `created`, and after verification update that row to `captured`, link it to a subscription, and open the billing period.

## CLI and AI usage

- `cli_devices` stores trusted CLI devices by user and machine fingerprint hash.
- `cli_oauth_codes` stores short-lived, one-time hashed authorization codes for browser-to-CLI login handoff.
- `cli_sessions` stores CLI login/session windows and hashed rotating refresh tokens. `refresh_token_expires_at = null` means the CLI session is rolling and remains valid until explicit logout, revoke, or account deletion.
- `projects` stores project/repository metadata without storing raw local paths.
- `agent_runs` stores high-level Nap agent runs and subagent runs.
- `usage_events` stores detailed AI CLI metering: model, provider, reasoning effort, tokens, command, duration, files read/changed, tests, security review flag, risk level, status, and metadata.
- `token_ledger` records grants, usage debits, refunds, payment credits, and manual adjustments.
- `usage_rollups_daily` gives fast dashboard charts and billing summaries.

## Security model

RLS is enabled across product tables.

- Users can read and update their own `profiles` and `individual_accounts`.
- Organization members can read organization data.
- Organization owners/admins/billing users can manage org billing and members.
- Payment writes and webhook processing should happen through server-side service-role routes only.
- `webhook_events` has no client policies by design.

## Razorpay integration flow

1. User logs in on the website.
2. User chooses a plan, such as Pro for $250/month.
3. Client calls `POST /api/razorpay/create-order` with the Supabase access token.
4. Server verifies the Supabase user, creates a Razorpay order, creates/updates an incomplete subscription, and inserts a `payments` row.
5. Client completes Razorpay checkout.
6. Client calls `POST /api/razorpay/verify-payment` with Razorpay IDs and signature.
7. Server verifies the signature, marks payment captured, activates subscription, creates/updates the billing period, and grants plan tokens through `token_ledger`.
8. CLI usage writes to `usage_events`, which debits tokens and updates rollups.

## Required environment variables

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
CLI_AUTH_JWT_SECRET=
RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=
```

`CLI_AUTH_JWT_SECRET` must be at least 32 random bytes and shared by all web
instances. Rotate it carefully because existing CLI access tokens are signed
with this secret; users can recover by refreshing or logging in again.
