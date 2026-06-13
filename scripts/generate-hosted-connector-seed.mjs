import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const providers = JSON.parse(await readFile(path.join(root, "data/hosted-connectors.json"), "utf8")).providers;
const catalog = JSON.parse(await readFile(path.join(root, "data/plugin-catalog.json"), "utf8")).plugins;
const catalogBySlug = new Map(catalog.map((plugin) => [plugin.slug, plugin]));

const rows = providers.map((provider) => {
    const plugin = catalogBySlug.get(provider.plugin);
    if (!plugin || plugin.integrationType !== "hosted_connector" || plugin.connectorIds.length !== 1) {
        throw new Error(`Hosted provider ${provider.plugin} must map to one catalog connector.`);
    }
    const configuration = {
        identityUrl: provider.identityUrl,
        identityIdField: provider.identityIdField,
        identityDisplayNameField: provider.identityDisplayNameField,
        identityMethod: provider.identityMethod || "GET",
        identityBody: provider.identityBody || null,
        identityRootField: provider.identityRootField || null,
        identityHeaders: provider.identityHeaders || {},
        extraAuthorizationParams: provider.extraAuthorizationParams || {},
        tokenClientAuth: provider.tokenClientAuth || "client_secret_post",
        providerApplicationStatus: "not_registered",
        setupStatus: "pending_provider_setup",
    };
    return `  (${sql(plugin.connectorIds[0])}, ${sql(provider.plugin)}, ${sql(provider.authorizationUrl)}, ${sql(provider.tokenUrl)}, ${sql(provider.revocationUrl)}, ${sqlArray(provider.scopes)}, ${sql(JSON.stringify(configuration))}::jsonb)`;
});

const output = `-- Generated from data/hosted-connectors.json. Do not edit provider values here.\n\ninsert into public.connector_definitions (\n  connector_key, plugin_id, provider, auth_type, authorization_url, token_url, revocation_url,\n  default_scopes, status, configuration\n)\nselect seed.connector_key, catalog.id, seed.provider, 'oauth2_pkce', seed.authorization_url,\n       seed.token_url, seed.revocation_url, seed.default_scopes, 'pending', seed.configuration\nfrom (values\n${rows.join(",\n")}\n) as seed(connector_key, plugin_slug, authorization_url, token_url, revocation_url, default_scopes, configuration)\njoin public.plugin_catalog catalog on catalog.slug = seed.plugin_slug\non conflict (connector_key) do update set\n  plugin_id = excluded.plugin_id,\n  provider = excluded.provider,\n  auth_type = excluded.auth_type,\n  authorization_url = excluded.authorization_url,\n  token_url = excluded.token_url,\n  revocation_url = excluded.revocation_url,\n  default_scopes = excluded.default_scopes,\n  status = excluded.status,\n  configuration = excluded.configuration,\n  updated_at = now();\n`;

await writeFile(
    path.join(root, "supabase/migrations/202606130010_seed_hosted_connectors.sql"),
    output,
    "utf8"
);

function sql(value) {
    if (value === null || value === undefined) return "null";
    return `'${String(value).replaceAll("'", "''")}'`;
}

function sqlArray(values) {
    return `array[${values.map(sql).join(",")}]::text[]`;
}
