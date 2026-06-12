import {
    GetSecretValueCommand,
    SecretsManagerClient,
} from "@aws-sdk/client-secrets-manager";

export type ProviderOAuthSecret = {
    clientSecret: string;
};

export async function loadProviderOAuthSecret(
    secretArn: string,
    client = new SecretsManagerClient({})
): Promise<ProviderOAuthSecret> {
    if (!secretArn.startsWith("arn:aws:secretsmanager:")) {
        throw new ProviderSecretError("Provider secret reference is invalid.");
    }
    const response = await client.send(new GetSecretValueCommand({ SecretId: secretArn }));
    const secret = response.SecretString || decodeBinarySecret(response.SecretBinary);
    if (!secret) throw new ProviderSecretError("Provider secret is empty.");

    try {
        const parsed = JSON.parse(secret) as Record<string, unknown>;
        if (typeof parsed.clientSecret !== "string" || !parsed.clientSecret.trim()) {
            throw new Error();
        }
        return { clientSecret: parsed.clientSecret };
    } catch {
        throw new ProviderSecretError("Provider OAuth secret has an invalid schema.");
    }
}

export class ProviderSecretError extends Error {}

function decodeBinarySecret(value?: Uint8Array) {
    return value ? Buffer.from(value).toString("utf8") : null;
}
