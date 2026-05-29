# Nap Supabase architecture

This schema is designed for Nap as an AI CLI product with website login, CLI authentication, individual accounts, organization accounts, manual access grants, usage metering, token accounting, and historical billing records.

## Account model

- `profiles` is the auth-facing user profile and maps one-to-one with `auth.users`.
- `individual_accounts` stores personal billing, token balances, usage totals, billing dates, and plan state for a single person.
- `organizations` stores team/company billing state: org name, admin account, price per seat, seat count, billing date, tokens, plan, and usage totals.
- `organization_members` links individual users into organizations with roles, seats, and optional per-seat pricing.

This keeps individual users separate from organizations while still allowing the same person to belong to one or more orgs.

## Manual access and historical billing

- `plans` defines Testing, Pro, Ultra, and Enterprise plan metadata.
- `access_grants` stores active manual hosted access for either an individual or an organization, including budget, used amount, period dates, and optional seat limit.
- `subscriptions` stores legacy or historical subscription records for either an individual or an organization.
- `billing_periods` stores monthly billing windows, amount due, amount paid, included tokens, and usage totals.
- `payments` stores historical payment records and provider IDs for auditability.
- `webhook_events` stores historical provider webhook events idempotently for auditability.

Hosted Nap access is granted manually with service-role writes. The website pricing page does not start self-serve checkout.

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

## Hosted access flow

1. User logs in on the website.
2. Nap operator grants individual or organization access with `public.grant_manual_access`.
3. User runs `nap login`, creating a CLI session.
4. `/v1/responses` verifies the CLI session and resolves the active access grant.
5. The proxy calls OpenAI only after grant, membership, seat, budget, and pricing checks pass.
6. CLI usage writes to `usage_events`, debits `access_grants.usage_used_cents`, and updates rollups.

## Required environment variables

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
CLI_AUTH_JWT_SECRET=
OPENAI_API_KEY=
```

`CLI_AUTH_JWT_SECRET` must be at least 32 random bytes and shared by all web
instances. Rotate it carefully because existing CLI access tokens are signed
with this secret; users can recover by refreshing or logging in again.
