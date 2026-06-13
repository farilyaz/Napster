import { AwsClient } from "aws4fetch";

const OBJECT_KEY_PATTERN = /^[a-zA-Z0-9][a-zA-Z0-9._/-]{0,511}$/;

export type R2Config = {
    accountId: string;
    bucket: string;
    accessKeyId: string;
    secretAccessKey: string;
};

export function cloudflareR2Config(): R2Config {
    const config = {
        accountId: process.env.CLOUDFLARE_R2_ACCOUNT_ID?.trim() || "",
        bucket: process.env.CLOUDFLARE_R2_BUCKET?.trim() || "",
        accessKeyId: process.env.CLOUDFLARE_R2_ACCESS_KEY_ID?.trim() || "",
        secretAccessKey: process.env.CLOUDFLARE_R2_SECRET_ACCESS_KEY?.trim() || "",
    };
    if (!config.accountId || !config.bucket || !config.accessKeyId || !config.secretAccessKey) {
        throw new R2ConfigurationError("Cloudflare R2 is not configured.");
    }
    return config;
}

export async function readR2Object(objectKey: string, config = cloudflareR2Config()) {
    const response = await signedR2Fetch("GET", objectKey, undefined, config);
    if (response.status === 404) throw new R2ObjectError("Plugin bundle was not found.", 404);
    if (!response.ok) throw new R2ObjectError("Plugin bundle storage is unavailable.", 502);
    return response;
}

export async function writeR2Object(
    objectKey: string,
    body: BodyInit,
    contentType: string,
    config = cloudflareR2Config()
) {
    const response = await signedR2Fetch("PUT", objectKey, body, config, contentType);
    if (!response.ok) throw new R2ObjectError("Plugin bundle could not be stored.", 502);
}

async function signedR2Fetch(
    method: "GET" | "PUT",
    objectKey: string,
    body: BodyInit | undefined,
    config: R2Config,
    contentType?: string
) {
    assertObjectKey(objectKey);
    const client = new AwsClient({
        accessKeyId: config.accessKeyId,
        secretAccessKey: config.secretAccessKey,
        service: "s3",
        region: "auto",
    });
    const encodedKey = objectKey.split("/").map(encodeURIComponent).join("/");
    const url = `https://${config.accountId}.r2.cloudflarestorage.com/${encodeURIComponent(config.bucket)}/${encodedKey}`;
    return client.fetch(url, {
        method,
        body,
        headers: contentType ? { "Content-Type": contentType } : undefined,
    });
}

function assertObjectKey(objectKey: string) {
    if (!OBJECT_KEY_PATTERN.test(objectKey) || objectKey.includes("..") || objectKey.includes("//")) {
        throw new R2ConfigurationError("Cloudflare R2 object key is invalid.");
    }
}

export class R2ConfigurationError extends Error {}
export class R2ObjectError extends Error {
    constructor(message: string, readonly status: number) {
        super(message);
    }
}
