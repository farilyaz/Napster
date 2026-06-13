# Nap Developer Plugin Marketplace

Nap owns the marketplace and connector control plane. The checked-out plugin source is treated as source material only; runtime catalog entries are served by Nap APIs, Nap OAuth pages, Nap credential storage, and the Nap `nap_apps` MCP gateway.

## Scope Gate

- `data/nap-marketplace-scope.json` is the authoritative 173-plugin scope registry.
- The production milestone contains exactly 30 included plugins: 9 Nap-hosted connectors and 21 local skill packages.
- Excluded plugins remain preserved in source but are hidden from APIs, CLI search, MCP discovery, recommendations, skills, and installation routes.
- CLI filtering is a defense-in-depth layer against stale backend data.

## Certification Gate

All 30 included plugins are visible with their setup state. Local skill packages are installable after package validation. Hosted connectors remain non-installable until `data/plugin-certifications.json` and the database mark them certified. Certification requires:

- official provider API, SDK, MCP, OAuth, API-key, service-account, webhook, or device-auth documentation;
- Nap-owned provider developer application or approved commercial/partner account;
- exact redirect URIs under `https://nap-code.com`;
- minimum OAuth scopes with written justification;
- read/write tool inventory with safety annotations;
- webhook verification, rate-limit, retry, and idempotency requirements;
- sandbox and production verification dates;
- privacy, terms, data-retention, support, and revocation review.

Plugins without official support, rejected Nap OAuth apps, unavailable partnerships, or provider terms blocking agent behavior must remain hidden. Scraping, copied ChatGPT credentials, shared accounts, private endpoints, and undocumented APIs are prohibited.

## Runtime Flow

1. CLI requests `/v1/marketplace/plugins` or compatibility `/v1/ps/plugins/list` with Nap CLI auth.
2. Nap returns all 30 included plugins with certification and installability state; excluded plugins are never returned.
3. Installations are recorded in Supabase and bundles are streamed from private Cloudflare R2 objects through authenticated Nap endpoints.
4. CLI verifies bundle SHA-256 and Ed25519 signatures before materializing into `~/.nap/plugins/cache`.
5. Provider OAuth starts at Nap endpoints and stores provider credentials server-side with versioned AES-256-GCM encryption. Keys are protected Vercel environment variables and credentials are encrypted in Supabase.
6. `/mcp` discovers `nap_apps`; `tools/list` returns only active connector accounts, certified included plugins, active tool rows, and tool adapters registered in the running gateway.
7. Disable, uninstall, revoke, reconnect, or policy changes invalidate local skills/MCP state.

## Required Before Production

- Vercel staging/production projects, protected environment variables, custom domain, and deployment access.
- Supabase production project, migrations, and a protected service-role secret in Vercel.
- Private Cloudflare R2 bucket and restricted object read/write credentials in Vercel.
- Nap Ed25519 plugin signing public key committed to CLI and private signing key kept outside Git.
- Provider OAuth apps, client secrets in protected Vercel variables, sandbox/prod accounts, and partnership approvals.
- Legal review for licenses, trademarks, consent text, privacy policy, terms, and retention.
- External security review and penetration test before enabling certified plugins.
