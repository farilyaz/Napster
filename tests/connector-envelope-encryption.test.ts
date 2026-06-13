import assert from "node:assert/strict";
import test from "node:test";
import {
    CredentialEncryptionError,
    decryptCredential,
    encryptCredential,
    decryptWithDataKey,
    encryptWithDataKey,
} from "../lib/connectors/envelope-encryption";

const dataKey = Buffer.alloc(32, 7);
const context = {
    connectorAccountId: "account-1",
    environment: "test",
};

test("credential envelope encryption round trips with authenticated context", () => {
    const plaintext = Buffer.from("provider-refresh-token", "utf8");
    const encrypted = encryptWithDataKey(plaintext, dataKey, context);
    const decrypted = decryptWithDataKey(encrypted, dataKey, context);

    assert.equal(decrypted.toString("utf8"), plaintext.toString("utf8"));
    assert.notEqual(Buffer.from(encrypted.ciphertext).toString("utf8"), plaintext.toString("utf8"));
});

test("credential encryption uses the configured Vercel key version", async () => {
    process.env.CONNECTOR_ENCRYPTION_KEY_VERSION = "v2";
    process.env.CONNECTOR_ENCRYPTION_KEY_CURRENT = Buffer.alloc(32, 9).toString("base64");
    const encrypted = await encryptCredential(Buffer.from("token"), context);

    assert.equal(encrypted.keyVersion, "v2");
    assert.equal((await decryptCredential(encrypted, context)).toString(), "token");
});

test("credential decryption supports one previous key during rotation", async () => {
    process.env.CONNECTOR_ENCRYPTION_KEY_VERSION = "v3";
    process.env.CONNECTOR_ENCRYPTION_KEY_CURRENT = Buffer.alloc(32, 10).toString("base64");
    process.env.CONNECTOR_ENCRYPTION_KEY_PREVIOUS_VERSION = "v2";
    process.env.CONNECTOR_ENCRYPTION_KEY_PREVIOUS = Buffer.alloc(32, 9).toString("base64");

    const encrypted = {
        ...encryptWithDataKey(Buffer.from("old-token"), Buffer.alloc(32, 9), context),
        encryptionAlgorithm: "AES-256-GCM" as const,
        keyVersion: "v2",
    };
    assert.equal((await decryptCredential(encrypted, context)).toString(), "old-token");
});

test("credential envelope encryption rejects changed account context", () => {
    const encrypted = encryptWithDataKey(Buffer.from("secret"), dataKey, context);

    assert.throws(
        () => decryptWithDataKey(encrypted, dataKey, { ...context, connectorAccountId: "account-2" }),
        (error) => error instanceof CredentialEncryptionError
    );
});

test("credential envelope encryption rejects ciphertext modification", () => {
    const encrypted = encryptWithDataKey(Buffer.from("secret"), dataKey, context);
    const modified = Buffer.from(encrypted.ciphertext);
    modified[0] ^= 1;

    assert.throws(
        () => decryptWithDataKey({ ...encrypted, ciphertext: modified }, dataKey, context),
        (error) => error instanceof CredentialEncryptionError
    );
});

test("credential envelope encryption requires a 256-bit data key", () => {
    assert.throws(
        () => encryptWithDataKey(Buffer.from("secret"), Buffer.alloc(16), context),
        (error) => error instanceof CredentialEncryptionError
    );
});
