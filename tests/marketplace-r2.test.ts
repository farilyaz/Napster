import assert from "node:assert/strict";
import test from "node:test";
import {
    cloudflareR2Config,
    R2ConfigurationError,
    readR2Object,
} from "../lib/marketplace/r2";

test("R2 configuration requires Cloudflare credentials", () => {
    const previous = process.env.CLOUDFLARE_R2_ACCOUNT_ID;
    delete process.env.CLOUDFLARE_R2_ACCOUNT_ID;
    assert.throws(cloudflareR2Config, (error) => error instanceof R2ConfigurationError);
    if (previous) process.env.CLOUDFLARE_R2_ACCOUNT_ID = previous;
});

test("R2 object access rejects traversal before making a request", async () => {
    await assert.rejects(
        () => readR2Object("plugins/../secret", {
            accountId: "account",
            bucket: "bucket",
            accessKeyId: "access",
            secretAccessKey: "secret",
        }),
        (error) => error instanceof R2ConfigurationError
    );
});
