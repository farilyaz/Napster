import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const tools = JSON.parse(await readFile(path.join(root, "data/connector-tools.json"), "utf8")).tools;
const catalog = JSON.parse(await readFile(path.join(root, "data/plugin-catalog.json"), "utf8")).plugins;
const connectorByPlugin = new Map(catalog
    .filter((plugin) => plugin.integrationType === "hosted_connector")
    .map((plugin) => [plugin.slug, plugin.connectorIds[0]]));

const rows = tools.map((tool) => {
    const connector = connectorByPlugin.get(tool.provider);
    if (!connector) throw new Error(`Tool ${tool.adapterKey} has no hosted connector.`);
    return `  (${sql(connector)}, ${sql(tool.name)}, ${sql(tool.adapterKey)}, ${sql(tool.title)}, ${sql(tool.description)}, ${sql(JSON.stringify(tool.inputSchema))}::jsonb, ${sqlArray(tool.requiredScopes)}, ${tool.readOnly}, ${tool.destructive}, ${tool.idempotent}, ${tool.externallyVisible}, ${tool.requiresConfirmation})`;
});

const output = `-- Generated from data/connector-tools.json. Tool rows remain pending until provider certification.\n\ninsert into public.connector_tools (\n  connector_id, tool_name, adapter_key, title, description, input_schema, required_scopes,\n  read_only, destructive, idempotent, externally_visible, requires_confirmation, status\n)\nselect definition.id, seed.tool_name, seed.adapter_key, seed.title, seed.description,\n       seed.input_schema, seed.required_scopes, seed.read_only, seed.destructive,\n       seed.idempotent, seed.externally_visible, seed.requires_confirmation, 'pending'\nfrom (values\n${rows.join(",\n")}\n) as seed(connector_key, tool_name, adapter_key, title, description, input_schema, required_scopes, read_only, destructive, idempotent, externally_visible, requires_confirmation)\njoin public.connector_definitions definition on definition.connector_key = seed.connector_key\non conflict (connector_id, tool_name) do update set\n  adapter_key = excluded.adapter_key,\n  title = excluded.title,\n  description = excluded.description,\n  input_schema = excluded.input_schema,\n  required_scopes = excluded.required_scopes,\n  read_only = excluded.read_only,\n  destructive = excluded.destructive,\n  idempotent = excluded.idempotent,\n  externally_visible = excluded.externally_visible,\n  requires_confirmation = excluded.requires_confirmation,\n  status = 'pending',\n  updated_at = now();\n`;

await writeFile(path.join(root, "supabase/migrations/202606130011_seed_connector_tools.sql"), output, "utf8");

function sql(value) {
    return `'${String(value).replaceAll("'", "''")}'`;
}

function sqlArray(values) {
    return `array[${values.map(sql).join(",")}]::text[]`;
}
