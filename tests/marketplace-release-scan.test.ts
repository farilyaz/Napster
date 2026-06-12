import assert from "node:assert/strict";
import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";

import { scanMarketplaceRelease } from "../scripts/scan-marketplace-release.mjs";

const targetDirectories = [
    "app/v1/connectors",
    "app/v1/mcp",
    "app/v1/marketplace",
    "lib/connectors",
    "lib/marketplace",
    "lib/mcp",
    "data",
];

test("marketplace release scan accepts Nap-owned connector identifiers", async () => {
    const root = await releaseTree('export const connector = "nap_connector_0123456789abcdef";');
    assert.deepEqual(await scanMarketplaceRelease(root), []);
});

test("marketplace release scan rejects ChatGPT URLs and legacy connector identifiers", async () => {
    const root = await releaseTree([
        'export const installUrl = "https://chatgpt.com/apps/example";',
        'export const connector = "connector_0123456789abcdef";',
    ].join("\n"));
    const violations = await scanMarketplaceRelease(root);
    assert.deepEqual(violations.map((entry) => entry.rule).sort(), ["ChatGPT URL", "legacy connector id"]);
});

async function releaseTree(source: string) {
    const root = await mkdtemp(path.join(os.tmpdir(), "nap-marketplace-scan-"));
    for (const directory of targetDirectories) {
        await mkdir(path.join(root, directory), { recursive: true });
    }
    await writeFile(path.join(root, "lib/connectors/runtime.ts"), source);
    await writeFile(path.join(root, "data/plugin-catalog.json"), "[]\n");
    return root;
}
