import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const targets = [
    "app/v1/connectors",
    "app/v1/mcp",
    "app/v1/marketplace",
    "lib/connectors",
    "lib/marketplace",
    "lib/mcp",
    "data/plugin-catalog.json",
    "docs/marketplace-plugins.md",
    "env.example",
];

const rules = [
    { name: "ChatGPT URL", pattern: /https?:\/\/([a-z0-9-]+\.)?chatgpt\.com\b/i },
    { name: "legacy ChatGPT URL", pattern: /https?:\/\/chat\.openai\.com\b/i },
    { name: "legacy connector id", pattern: /["'`]connector_[a-f0-9]{16,}/i },
    { name: "Apps SDK connector id", pattern: /["'`]asdk_app_[a-f0-9]{16,}/i },
    { name: "hosted marketplace upstream", pattern: /\bPLUGIN_UPSTREAM\b/ },
    { name: "retired connector upstream", pattern: /NAP_(?:APPS_MCP|PLUGIN_CATALOG)_UPSTREAM_/ },
    { name: "retired AWS connector runtime", pattern: /AWS KMS|AWS staging|Secrets Manager|CloudFront\/S3/i },
];

export async function scanMarketplaceRelease(baseDir = root) {
    const violations = [];
    for (const target of targets) {
        const absolute = path.join(baseDir, target);
        for (const file of await filesUnder(absolute)) {
            const contents = await readFile(file, "utf8");
            for (const rule of rules) {
                const match = contents.match(rule.pattern);
                if (match) {
                    violations.push({
                        file: path.relative(baseDir, file),
                        rule: rule.name,
                        value: match[0],
                    });
                }
            }
        }
    }
    return violations;
}

async function filesUnder(target) {
    const stat = await import("node:fs/promises")
        .then(({ stat }) => stat(target))
        .catch((error) => {
            if (error?.code === "ENOENT") return null;
            throw error;
        });
    if (!stat) return [];
    if (stat.isFile()) return [target];

    const files = [];
    for (const entry of await readdir(target, { withFileTypes: true })) {
        const child = path.join(target, entry.name);
        if (entry.isDirectory()) files.push(...await filesUnder(child));
        else if (entry.isFile() && /\.(?:json|mjs|ts|tsx)$/.test(entry.name)) files.push(child);
    }
    return files;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    run().catch((error) => {
        console.error(error);
        process.exitCode = 1;
    });
}

async function run() {
    const violations = await scanMarketplaceRelease();
    if (violations.length) {
        for (const violation of violations) {
            console.error(`${violation.file}: ${violation.rule}: ${violation.value}`);
        }
        process.exitCode = 1;
    } else {
        console.log("Marketplace release policy passed.");
    }
}
