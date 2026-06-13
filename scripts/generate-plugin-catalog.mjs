import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import process from "node:process";

const websiteRoot = process.cwd();
const sourceRoot = path.resolve(process.env.NAP_PLUGINS_SOURCE || "../plugins");
const scopePath = path.join(websiteRoot, "data/nap-marketplace-scope.json");
const marketplacePath = path.join(sourceRoot, ".agents/plugins/marketplace.json");
const outputPath = path.join(websiteRoot, "data/plugin-catalog.json");

const [scopeRegistry, marketplace] = await Promise.all([
    readJson(scopePath),
    readJson(marketplacePath),
]);

const included = new Set(
    scopeRegistry.plugins
        .filter((entry) => entry.status === "included")
        .map((entry) => entry.plugin)
);
const integrationTypes = new Map(
    scopeRegistry.plugins.map((entry) => [entry.plugin, entry.integrationType])
);
const marketplaceByName = new Map(
    marketplace.plugins.map((plugin) => [plugin.name, plugin])
);

const plugins = [];
for (const slug of [...included].sort()) {
    const marketplaceEntry = marketplaceByName.get(slug);
    if (!marketplaceEntry) {
        throw new Error(`Included plugin ${slug} is missing from the source marketplace.`);
    }

    const pluginRoot = path.join(sourceRoot, "plugins", slug);
    const manifest = await readJson(path.join(pluginRoot, ".codex-plugin/plugin.json"));
    const apps = await readOptionalJson(path.join(pluginRoot, ".app.json"));
    const mcp = await readOptionalJson(path.join(pluginRoot, ".mcp.json"));
    const connectorIds = Object.values(apps?.apps || {})
        .map((app) => app?.id)
        .filter((id) => typeof id === "string")
        .map(napConnectorId);

    plugins.push({
        slug,
        version: manifest.version,
        displayName: napText(manifest.interface?.displayName || manifest.name),
        description: napText(manifest.description),
        category: marketplaceEntry.category,
        integrationType: integrationTypes.get(slug),
        keywords: (manifest.keywords || [])
            .map(napText)
            .filter((keyword) => keyword.toLowerCase() !== "openai"),
        installationPolicy: marketplaceEntry.policy?.installation || "AVAILABLE",
        authenticationPolicy: marketplaceEntry.policy?.authentication || "NONE",
        interface: sanitizeInterface(manifest.interface),
        connectorIds: [...new Set(connectorIds)].sort(),
        surfaces: {
            apps: connectorIds.length > 0,
            mcp: Boolean(mcp),
            skills: Boolean(manifest.skills),
        },
    });
}

await writeFile(
    outputPath,
    `${JSON.stringify({ schemaVersion: 1, plugins }, null, 2)}\n`,
    "utf8"
);
console.log(`Wrote ${plugins.length} included plugins to ${outputPath}`);

function sanitizeInterface(value = {}) {
    return {
        displayName: napText(value.displayName) || null,
        shortDescription: napText(value.shortDescription) || null,
        longDescription: napText(value.longDescription) || null,
        category: value.category || null,
        capabilities: value.capabilities || [],
        websiteURL: providerUrl(value.websiteURL),
        privacyPolicyURL: providerUrl(value.privacyPolicyURL),
        termsOfServiceURL: providerUrl(value.termsOfServiceURL),
        brandColor: value.brandColor || null,
        defaultPrompt: Array.isArray(value.defaultPrompt)
            ? value.defaultPrompt.map(napText)
            : napText(value.defaultPrompt) || [],
    };
}

function napText(value) {
    if (typeof value !== "string") return value;
    return value.replaceAll("ChatGPT", "Nap").replaceAll("Codex", "Nap");
}

function providerUrl(value) {
    if (!value) return null;
    try {
        const hostname = new URL(value).hostname.toLowerCase();
        if (hostname === "chatgpt.com" || hostname.endsWith(".chatgpt.com")) return null;
        if (hostname === "openai.com" || hostname.endsWith(".openai.com")) return null;
    } catch {
        return null;
    }
    return value;
}

function napConnectorId(id) {
    if (!id.startsWith("connector_") && !id.startsWith("asdk_app_")) return id;
    let hash = 0xcbf29ce484222325n;
    for (const byte of Buffer.from(id)) {
        hash ^= BigInt(byte);
        hash = BigInt.asUintN(64, hash * 0x100000001b3n);
    }
    return `nap_connector_${hash.toString(16).padStart(16, "0")}`;
}

async function readJson(filePath) {
    return JSON.parse(await readFile(filePath, "utf8"));
}

async function readOptionalJson(filePath) {
    try {
        return await readJson(filePath);
    } catch (error) {
        if (error?.code === "ENOENT") return null;
        throw error;
    }
}
