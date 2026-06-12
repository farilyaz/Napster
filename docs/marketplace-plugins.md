# Nap Developer Plugin Marketplace

Nap owns the marketplace and connector control plane. The checked-out plugin source is treated as source material only; runtime catalog entries are served by Nap APIs, Nap OAuth pages, Nap credential storage, and the Nap `nap_apps` MCP gateway.

## Scope Gate

- `data/nap-marketplace-scope.json` is the authoritative 173-plugin scope registry.
- Included plugins target software development, productivity, design, payments, DevOps, data, security, communication, and related engineering workflows.
- Excluded plugins remain preserved in source but are hidden from APIs, CLI search, MCP discovery, recommendations, skills, and installation routes.
- CLI filtering is a defense-in-depth layer against stale backend data.

## Certification Gate

Every included plugin is hidden until `data/plugin-certifications.json` marks it certified and the database connector/tool rows are active. Certification requires:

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
2. Nap returns only included and certified plugins.
3. Installations are recorded in Supabase and bundles are served from private signed CloudFront/S3 paths.
4. CLI verifies bundle SHA-256 and Ed25519 signatures before materializing into `~/.nap/plugins/cache`.
5. Provider OAuth starts at Nap endpoints and stores provider credentials server-side with AWS KMS envelope encryption.
6. `/mcp` discovers `nap_apps`; `tools/list` returns only active connector accounts, certified included plugins, active tool rows, and tool adapters registered in the running gateway.
7. Disable, uninstall, revoke, reconnect, or policy changes invalidate local skills/MCP state.

## Required Before Production

- AWS staging/production accounts, VPC/subnets, ACM certificate, DNS, and billing.
- Supabase production project and service role secret stored in AWS Secrets Manager.
- Nap Ed25519 plugin signing public key committed to CLI and private signing key kept outside Git.
- Provider OAuth apps, client secrets in Secrets Manager, sandbox/prod accounts, and partnership approvals.
- Legal review for licenses, trademarks, consent text, privacy policy, terms, and retention.
- External security review and penetration test before enabling certified plugins.
