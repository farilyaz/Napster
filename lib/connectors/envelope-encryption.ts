import crypto from "node:crypto";

const ALGORITHM = "AES-256-GCM";
const IV_BYTES = 12;
const AUTH_TAG_BYTES = 16;

export type EncryptedCredential = {
    ciphertext: Uint8Array;
    nonce: Uint8Array;
    encryptionAlgorithm: typeof ALGORITHM;
    keyVersion: string;
};

export async function encryptCredential(
    plaintext: Uint8Array,
    encryptionContext: Record<string, string>
): Promise<EncryptedCredential> {
    const { key, version } = currentEncryptionKey();
    const encrypted = encryptWithDataKey(plaintext, key, encryptionContext);
    return { ...encrypted, encryptionAlgorithm: ALGORITHM, keyVersion: version };
}

export async function decryptCredential(
    encrypted: EncryptedCredential,
    encryptionContext: Record<string, string>
) {
    if (encrypted.encryptionAlgorithm !== ALGORITHM) {
        throw new CredentialEncryptionError("Unsupported credential encryption algorithm.");
    }
    return decryptWithDataKey(encrypted, encryptionKeyForVersion(encrypted.keyVersion), encryptionContext);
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

function currentEncryptionKey() {
    const version = process.env.CONNECTOR_ENCRYPTION_KEY_VERSION?.trim();
    if (!version || !/^[a-zA-Z0-9._-]{1,32}$/.test(version)) {
        throw new CredentialEncryptionError("Connector encryption key version is not configured.");
    }
    return {
        version,
        key: readEncryptionKey("CONNECTOR_ENCRYPTION_KEY_CURRENT"),
    };
}

function encryptionKeyForVersion(version: string) {
    const currentVersion = process.env.CONNECTOR_ENCRYPTION_KEY_VERSION?.trim();
    if (version === currentVersion) return readEncryptionKey("CONNECTOR_ENCRYPTION_KEY_CURRENT");
    const previousVersion = process.env.CONNECTOR_ENCRYPTION_KEY_PREVIOUS_VERSION?.trim();
    if (version === previousVersion) return readEncryptionKey("CONNECTOR_ENCRYPTION_KEY_PREVIOUS");
    throw new CredentialEncryptionError("Connector credential key version is unavailable.");
}

function readEncryptionKey(name: string) {
    const encoded = process.env[name];
    if (!encoded) throw new CredentialEncryptionError(`${name} is not configured.`);
    const key = Buffer.from(encoded, "base64");
    assertDataKey(key);
    return key;
}
