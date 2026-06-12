import {
    DecryptCommand,
    GenerateDataKeyCommand,
    KMSClient,
} from "@aws-sdk/client-kms";
import crypto from "node:crypto";

const ALGORITHM = "AES-256-GCM";
const IV_BYTES = 12;
const AUTH_TAG_BYTES = 16;

export type EncryptedCredential = {
    ciphertext: Uint8Array;
    encryptedDataKey: Uint8Array;
    nonce: Uint8Array;
    encryptionAlgorithm: typeof ALGORITHM;
    kmsKeyId: string;
};

export async function encryptCredential(
    plaintext: Uint8Array,
    encryptionContext: Record<string, string>,
    kms = new KMSClient({})
): Promise<EncryptedCredential> {
    const configuredKeyId = process.env.CONNECTOR_KMS_KEY_ID;
    if (!configuredKeyId) throw new CredentialEncryptionError("Connector KMS key is not configured.");

    const response = await kms.send(new GenerateDataKeyCommand({
        KeyId: configuredKeyId,
        KeySpec: "AES_256",
        EncryptionContext: encryptionContext,
    }));
    if (!response.Plaintext || !response.CiphertextBlob || !response.KeyId) {
        throw new CredentialEncryptionError("KMS did not return a complete data key.");
    }

    try {
        const encrypted = encryptWithDataKey(plaintext, response.Plaintext, encryptionContext);
        return {
            ...encrypted,
            encryptedDataKey: response.CiphertextBlob,
            encryptionAlgorithm: ALGORITHM,
            kmsKeyId: response.KeyId,
        };
    } finally {
        response.Plaintext.fill(0);
    }
}

export async function decryptCredential(
    encrypted: EncryptedCredential,
    encryptionContext: Record<string, string>,
    kms = new KMSClient({})
) {
    if (encrypted.encryptionAlgorithm !== ALGORITHM) {
        throw new CredentialEncryptionError("Unsupported credential encryption algorithm.");
    }
    const response = await kms.send(new DecryptCommand({
        CiphertextBlob: encrypted.encryptedDataKey,
        KeyId: encrypted.kmsKeyId,
        EncryptionContext: encryptionContext,
    }));
    if (!response.Plaintext) {
        throw new CredentialEncryptionError("KMS did not return a plaintext data key.");
    }

    try {
        return decryptWithDataKey(encrypted, response.Plaintext, encryptionContext);
    } finally {
        response.Plaintext.fill(0);
    }
}

export function encryptWithDataKey(
    plaintext: Uint8Array,
    dataKey: Uint8Array,
    encryptionContext: Record<string, string>
) {
    assertDataKey(dataKey);
    const nonce = crypto.randomBytes(IV_BYTES);
    const cipher = crypto.createCipheriv("aes-256-gcm", dataKey, nonce);
    cipher.setAAD(contextBytes(encryptionContext));
    const ciphertext = Buffer.concat([
        cipher.update(plaintext),
        cipher.final(),
        cipher.getAuthTag(),
    ]);
    return { ciphertext, nonce };
}

export function decryptWithDataKey(
    encrypted: Pick<EncryptedCredential, "ciphertext" | "nonce">,
    dataKey: Uint8Array,
    encryptionContext: Record<string, string>
) {
    assertDataKey(dataKey);
    if (encrypted.nonce.byteLength !== IV_BYTES || encrypted.ciphertext.byteLength < AUTH_TAG_BYTES) {
        throw new CredentialEncryptionError("Encrypted credential payload is invalid.");
    }
    const ciphertext = Buffer.from(encrypted.ciphertext);
    const authTag = ciphertext.subarray(ciphertext.length - AUTH_TAG_BYTES);
    const payload = ciphertext.subarray(0, ciphertext.length - AUTH_TAG_BYTES);
    const decipher = crypto.createDecipheriv("aes-256-gcm", dataKey, encrypted.nonce);
    decipher.setAAD(contextBytes(encryptionContext));
    decipher.setAuthTag(authTag);
    try {
        return Buffer.concat([decipher.update(payload), decipher.final()]);
    } catch {
        throw new CredentialEncryptionError("Encrypted credential authentication failed.");
    }
}

export class CredentialEncryptionError extends Error {}

function assertDataKey(dataKey: Uint8Array) {
    if (dataKey.byteLength !== 32) {
        throw new CredentialEncryptionError("Credential data key must be 256 bits.");
    }
}

function contextBytes(context: Record<string, string>) {
    const entries = Object.entries(context).sort(([left], [right]) => left.localeCompare(right));
    return Buffer.from(JSON.stringify(entries), "utf8");
}
