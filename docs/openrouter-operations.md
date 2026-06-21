# OpenRouter proxy operations

Nap calls OpenRouter only from the hosted proxy. The CLI and dashboard must never receive `OPENROUTER_API_KEY`.

## Required configuration

- `OPENROUTER_API_KEY`: server-only credential.
- `OPENROUTER_BASE_URL`: defaults to `https://openrouter.ai/api/v1`.
- `OPENROUTER_SITE_URL` and `OPENROUTER_APP_NAME`: attribution headers.
- `NAP_RETAIL_COST_MULTIPLIER`: defaults to `1.25`.
- `NAP_INITIAL_RESERVATION_OUTPUT_TOKENS`: bounded initial reservation tranche.

The proxy uses `/responses` for generation and compatibility compaction. It refreshes `/models` every five minutes and stores successful metadata in `openrouter_model_snapshots`.

## Database rollout

Review and apply the `202606210001` through `202606210005` migrations in order. They are intentionally not applied by a branch deployment. Verify the new reservation RPCs, usage rollup trigger, canonical entitlement RPC, and model snapshot table before enabling traffic.

## Error classification

- `quota_exhausted`: the active Nap grant has no retail-cost budget remaining.
- `openrouter_credits_exhausted`: Nap's provider credential or provider credits need operator action; this is never shown as user plan exhaustion.
- `429`, `502`, `503`: retried only before a response stream begins, with `Retry-After` and bounded jitter.
- Mid-stream failure: preserve the emitted response and usage record; never replay it as a new generation automatically.

## Verification

1. Request `/v1/models` with an authenticated CLI session and confirm the selected public model reports its locked upstream, context window, output limit, and freshness.
2. Generate one non-streaming and one streaming response and compare stored native usage/cost with OpenRouter's generation record.
3. Run concurrent requests against a small test grant and confirm `used + reserved` never authorizes beyond the budget.
4. Confirm `/api/dashboard`, usage CSV export, and invoice access are isolated to the signed-in profile or organization.
5. Exhaust only the test grant and verify other accounts remain unaffected.
