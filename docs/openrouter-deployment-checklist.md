# OpenRouter deployment checklist

This branch does not apply migrations or deploy itself.

- Confirm `OPENROUTER_API_KEY` exists only in server runtime environments.
- Apply migrations `202606210001` through `202606210005` in order and refresh the Supabase schema cache.
- Confirm the service role can call reservation/finalization RPCs and write model snapshots; anon/authenticated roles cannot.
- Verify OpenRouter `/models` contains every locked upstream before enabling production traffic.
- Compare a test generation's generation ID, native cost, token categories, and 1.25 retail cost with `usage_events`.
- Test `429`, `502`, `503`, and `402` separately; only `quota_exhausted` may produce a user plan-limit message.
- Test concurrent reservation extension at the exact grant boundary and confirm unused reservations are released.
- Verify dashboard metrics, usage CSV, billing CSV, and invoice ownership with two isolated accounts.
- Keep the previous deployment available for rollback. Database migrations are additive and should remain compatible with the previous application version.
