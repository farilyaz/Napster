import assert from "node:assert/strict";
import test from "node:test";
import {
    CURATED_SOURCE_DOWNLOAD_URL,
    CURATED_SOURCE_OBJECT_KEY,
    curatedSourceArchiveMetadata,
} from "../lib/marketplace/source-archive";

test("curated source archive is Nap-owned and scoped to 30 plugins", () => {
    assert.equal(CURATED_SOURCE_DOWNLOAD_URL.startsWith("https://nap-code.com/"), true);
    assert.equal(CURATED_SOURCE_OBJECT_KEY, "marketplace/source/nap-plugins.zip");
    assert.deepEqual(curatedSourceArchiveMetadata().scope, {
        included: 30,
        excluded: 143,
        total: 173,
    });
});
