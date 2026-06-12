import assert from "node:assert/strict";
import test from "node:test";
import {
    CredentialEncryptionError,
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
