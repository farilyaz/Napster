# Nap Sync Enterprise Hardening

This branch adds the hosted model and usage foundations needed for enterprise Nap CLI access.

## Required Production Environment

Set these only on the backend deployment that serves `api.nap-code.com`:

- `OPENAI_API_KEY`
- `MINIMAX_API_KEY`
- `NAP_USAGE_RETAIL_MULTIPLIER=1.25`
- `NAP_PROXY_UPSTREAM_GPT_5_5=gpt-5.5`
- `NAP_PROXY_UPSTREAM_GPT_5_4=gpt-5.4`
- `NAP_PROXY_UPSTREAM_GPT_5_4_MINI=gpt-5.4-mini`
- `NAP_PROXY_UPSTREAM_GPT_5_3_CODEX=gpt-5.3-codex`
- `NAP_PROXY_UPSTREAM_CLAUDE_OPUS_4_8=gpt-5.5`
- `NAP_PROXY_UPSTREAM_CLAUDE_SONNET_4_6=gpt-5.3-codex`
- `NAP_PROXY_UPSTREAM_MINIMAX_M3=MiniMax-M3`
- `NAP_PROXY_UPSTREAM_MINIMAX_M2_7=MiniMax-M2.7`

Optional provider URL overrides:

- `OPENAI_RESPONSES_URL`
- `OPENAI_RESPONSES_COMPACT_URL`
- `MINIMAX_OPENAI_BASE_URL`
- `MINIMAX_RESPONSES_URL`
- `MINIMAX_RESPONSES_COMPACT_URL`

Never expose provider API keys to the CLI or browser.

## Migration Order

Apply migrations in timestamp order. The sync branch adds:

- `202606100001_sync_model_pricing.sql`
- `202606100002_proxy_usage_reservations.sql`
- `202606100003_manual_billing.sql`
- `202606100004_manual_billing_helpers.sql`

After applying migrations, run `supabase/manual_access_health_check.sql` for the target user/session. The health check should show the access resolver, pricing rows, manual grant, and current CLI session.

Run `supabase/expire_proxy_usage_reservations.sql` from a service-role maintenance job or the Supabase SQL editor to reclaim expired reservations after disconnects, failed streams, or abandoned retries.

## Usage Accounting Contract

Provider usage remains exact internally:

- input tokens
- cached input tokens
- uncached input tokens
- output tokens
- reasoning output tokens
- provider cost

Plan usage is retail metered:

```text
billable_cost_cents = provider_cost_cents * 1.25
```

Dashboards and CLI status should show plan usage, included usage, or Nap credits. Raw provider cost is for internal audit and support only.

## Guardrail Flow

Every hosted model request must pass this order:

1. Verify CLI bearer token and session revocation.
2. Resolve individual or organization manual access grant.
3. Verify token balance and grant budget.
4. Verify model pricing.
5. Reserve estimated billable spend.
6. Call provider with backend API key.
7. Record exact usage.
8. Finalize or release the reservation.

No provider request should run after access, pricing, or reservation denial.

## Manual Billing

Use `billing_invoices` and `manual_payments` for enterprise billing visibility. Operators can create rows directly or call:

- `public.record_manual_billing_invoice(jsonb)`
- `public.record_manual_payment(jsonb)`

These tables do not depend on Razorpay. Historical `payments` and `billing_periods` rows stay readable for audit.
