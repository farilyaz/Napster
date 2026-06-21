# Nap API Backend

`api.nap-code.com` is served by the website Next.js deployment and exposes the hosted CLI proxy under `/v1`.

## Routes

- `GET /v1/models` returns the static Nap-hosted model catalog and an `ETag`.
- `POST /v1/responses` validates the Nap CLI bearer token, rewrites the public model slug to the configured upstream model, injects provider API keys server-side, and forwards the request through the configured provider adapter.
- `GET|POST /cli/bootstrap` returns non-secret CLI auth metadata, hosted tool scopes, and proxy configuration booleans for doctor/login diagnostics.
- `GET /v1/hosted-tools/health` validates the Nap CLI bearer token and reports auth, manual access grant, membership, balance, seat, and hosted-tool proxy readiness without exposing secrets.
- `POST|GET|DELETE /v1/mcp/apps` forwards hosted Apps/MCP Streamable HTTP traffic with backend-only upstream credentials.
- `/v1/ps/plugins/*`, `/v1/plugins/*`, and `/v1/public/plugins/*` forward allowlisted plugin catalog actions used by the CLI.

## Public Models

The proxy exposes exactly these public slugs:

- `gpt-5.5`
- `gpt-5.4`
- `gpt-5.4-mini`
- `gpt-5.3-codex`
- `claude-opus-4-8`, routed by default to `gpt-5.5`
- `claude-sonnet-4-7`, routed through OpenRouter to `openai/gpt-5.3-codex`
- `minimax-m3`, routed through OpenRouter to `minimax/minimax-m3`
- `minimax-m2.7`, routed through OpenRouter to `minimax/minimax-m3`

## Auth And Keys

Clients authenticate with Nap CLI access tokens from the website login flow. The proxy checks token issuer, audience, expiry, token type, profile/session IDs, and `cli_sessions` revocation state before any upstream call.

CLI access tokens are issued for issuer `https://auth.nap-code.com`, audience `nap-cli`, and include hosted scopes for models, Apps/MCP, and plugin catalog access. The proxy still accepts legacy `https://www.nap-code.com` tokens during the transition window:

- `model-proxy:chat.completions`
- `model-proxy:models.read`
- `hosted-tools:mcp.apps`
- `hosted-tools:plugins.read`
- `hosted-tools:plugins.write`

Provider API keys must stay on the server. Hosted Nap CLI mode should not require `OPENAI_API_KEY`, `MINIMAX_API_KEY`, or `ANTHROPIC_API_KEY` on the user machine.

Expired access tokens return `401` with `error.code = "token_expired"` plus `X-Nap-Error-Code` and `X-OpenAI-Authorization-Error` headers so the CLI can refresh and retry without interrupting the session.

Hosted usage is manually granted. A CLI session must resolve to an active individual or organization access grant with remaining budget before `/v1/responses` calls any provider. Organization grants also require active membership and must stay within the configured seat limit.

## Usage Metering

Usage records keep raw provider token counts separate from Nap billable usage:

- raw categories: uncached input, cached input, output, reasoning output, and total tokens.
- provider cost: computed from `model_pricing` for the upstream provider model.
- billable cost: provider cost multiplied by `NAP_USAGE_RETAIL_MULTIPLIER`, default `1.25`.
- attribution: access grant, profile, organization, organization member, CLI session, public model slug, upstream model, request ID, and pricing snapshot.

The proxy must fail closed with `pricing_not_configured` if an enabled upstream model does not have an active pricing row.

## Hosted MCP And Plugins

Hosted Apps/MCP and remote plugin catalog access use the same Nap CLI bearer
tokens as the model proxy. The backend verifies the CLI session, manual access
grant, organization membership when applicable, seat limit, and remaining quota
before forwarding anything upstream.

`nap doctor` should call `/v1/hosted-tools/health` with the active CLI token.
Use that health result to distinguish stale auth, missing access grant,
membership/seat/quota rejection, and missing upstream proxy configuration. The
normal TUI should keep showing short user-facing messages; doctor and verbose
diagnostics can show stable error codes.

The proxy is intentionally narrow. Plugin requests are restricted to the known
catalog, install, uninstall, skill-read, shared, and workspace routes used by
the CLI. Unknown plugin paths return `plugin_proxy_unavailable`.

Required backend-only variables:

- `NAP_APPS_MCP_UPSTREAM_URL`
- `NAP_APPS_MCP_UPSTREAM_BEARER_TOKEN`
- `NAP_PLUGIN_CATALOG_UPSTREAM_URL`
- `NAP_PLUGIN_CATALOG_UPSTREAM_BEARER_TOKEN`

If upstream configuration is missing, the backend fails closed with
`mcp_proxy_unavailable` or `plugin_proxy_unavailable`. Do not log request
bodies, user authorization headers, or upstream bearer tokens.

## Deployment

Set the variables in `env.example` on the Vercel project that serves `api.nap-code.com`. `OPENAI_API_KEY` is required for `/v1/responses`; the `NAP_PROXY_UPSTREAM_*` variables let production retarget public model slugs without changing CLI releases. The `NAP_APPS_MCP_*` and `NAP_PLUGIN_CATALOG_*` variables are required before enabling hosted Apps/MCP or remote plugin marketplace flows.

Apply the usage pricing migrations and every manual-access migration before
enabling hosted responses in production:

- `202605300001_manual_access_grants.sql`
- `202605300002_manual_grant_usage_rpc.sql`
- `202605300003_manual_access_admin_helpers.sql`
- `202605300004_manual_access_resolver_rpc.sql`
- `202605300005_manual_access_email_helper.sql`

After deploying, run `supabase/manual_access_health_check.sql` against
production Supabase for the affected user. `/v1/responses` should not reach
OpenAI until `resolve_proxy_access` reports an active manual grant with
remaining balance.
