import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const publisher = readFileSync(
    new URL("../scripts/publish-curated-source.mjs", import.meta.url),
    "utf8"
);

test("curated source publisher copies only included plugins", () => {
    assert.match(publisher, /scope\.plugins/);
    assert.match(publisher, /record\.status === "included"/);
    assert.match(publisher, /Expected 30 included plugins/);
    assert.match(publisher, /\.filter\(\(plugin\) => included\.has\(plugin\.name\)\)/);
});

test("curated source publisher targets the private Nap R2 object", () => {
    assert.match(publisher, /CLOUDFLARE_R2_SECRET_ACCESS_KEY/);
    assert.match(publisher, /marketplace\/source\/nap-plugins\.zip/);
    assert.doesNotMatch(publisher, /chatgpt\.com|openai\/plugins/i);
});
