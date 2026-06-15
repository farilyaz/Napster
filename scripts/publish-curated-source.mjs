import { AwsClient } from "aws4fetch";
import { cp, mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";

const root = process.cwd();
const sourceRoot = path.resolve(
    process.env.NAP_PLUGIN_SOURCE_DIR || path.join(root, "..", "plugins")
);
const scope = JSON.parse(
    await readFile(path.join(root, "data/nap-marketplace-scope.json"), "utf8")
);
const sourceMarketplace = JSON.parse(
    await readFile(path.join(sourceRoot, ".agents/plugins/marketplace.json"), "utf8")
);
const included = new Set(
    scope.plugins
        .filter((record) => record.status === "included")
        .map((record) => record.plugin)
);

if (included.size !== 29) {
    throw new Error(`Expected 29 included plugins, found ${included.size}.`);
}

const sourceEntries = new Map(
    sourceMarketplace.plugins.map((plugin) => [plugin.name, plugin])
);
const missing = [...included].filter((plugin) => !sourceEntries.has(plugin));
if (missing.length) {
    throw new Error(`Source marketplace is missing: ${missing.join(", ")}.`);
}

const stagingParent = await mkdtemp(path.join(tmpdir(), "nap-curated-source-"));
const staging = path.join(stagingParent, "nap-plugins");
const archive = path.join(stagingParent, "nap-plugins.zip");

try {
    await mkdir(path.join(staging, ".agents/plugins"), { recursive: true });
    await mkdir(path.join(staging, "plugins"), { recursive: true });

    for (const plugin of [...included].sort()) {
        await cp(
            path.join(sourceRoot, "plugins", plugin),
            path.join(staging, "plugins", plugin),
            { recursive: true, errorOnExist: true }
        );
    }

    const marketplace = {
        name: "nap-curated",
        interface: { displayName: "Nap curated" },
        plugins: sourceMarketplace.plugins
            .filter((plugin) => included.has(plugin.name))
            .map((plugin) => ({
                ...plugin,
                source: { source: "local", path: `./plugins/${plugin.name}` },
            })),
    };
    await writeFile(
        path.join(staging, ".agents/plugins/marketplace.json"),
        `${JSON.stringify(marketplace, null, 2)}\n`
    );

    const zipped = spawnSync("zip", ["-q", "-r", archive, "."], {
        cwd: staging,
        encoding: "utf8",
    });
    if (zipped.status !== 0) {
        throw new Error(`zip failed: ${zipped.stderr || zipped.stdout}`);
    }

    if (process.env.NAP_MARKETPLACE_DRY_RUN === "1") {
        console.log(`Validated ${included.size} curated plugins without uploading.`);
    } else {
        await uploadArchive(archive);
        console.log(`Published ${included.size} curated plugins to Cloudflare R2.`);
    }
} finally {
    await rm(stagingParent, { recursive: true, force: true });
}

async function uploadArchive(file) {
    const accountId = required("CLOUDFLARE_R2_ACCOUNT_ID");
    const bucket = required("CLOUDFLARE_R2_BUCKET");
    const accessKeyId = required("CLOUDFLARE_R2_ACCESS_KEY_ID");
    const secretAccessKey = required("CLOUDFLARE_R2_SECRET_ACCESS_KEY");
    const body = await readFile(file);
    const client = new AwsClient({
        accessKeyId,
        secretAccessKey,
        service: "s3",
        region: "auto",
    });
    const response = await client.fetch(
        `https://${accountId}.r2.cloudflarestorage.com/${encodeURIComponent(bucket)}/marketplace/source/nap-plugins.zip`,
        {
            method: "PUT",
            headers: { "Content-Type": "application/zip" },
            body,
        }
    );
    if (!response.ok) {
        throw new Error(`R2 upload failed with status ${response.status}.`);
    }
}

function required(name) {
    const value = process.env[name]?.trim();
    if (!value) throw new Error(`${name} is required.`);
    return value;
}
