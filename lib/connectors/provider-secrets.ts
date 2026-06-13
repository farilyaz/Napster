export type ProviderOAuthSecret = {
    clientId: string;
    clientSecret: string;
};

const PROVIDER_ENV: Record<string, { clientId: string; clientSecret: string }> = {
    github: { clientId: "GITHUB_CONNECTOR_CLIENT_ID", clientSecret: "GITHUB_CONNECTOR_CLIENT_SECRET" },
    slack: { clientId: "SLACK_CONNECTOR_CLIENT_ID", clientSecret: "SLACK_CONNECTOR_CLIENT_SECRET" },
    "google-drive": { clientId: "GOOGLE_DRIVE_CONNECTOR_CLIENT_ID", clientSecret: "GOOGLE_DRIVE_CONNECTOR_CLIENT_SECRET" },
    figma: { clientId: "FIGMA_CONNECTOR_CLIENT_ID", clientSecret: "FIGMA_CONNECTOR_CLIENT_SECRET" },
    linear: { clientId: "LINEAR_CONNECTOR_CLIENT_ID", clientSecret: "LINEAR_CONNECTOR_CLIENT_SECRET" },
    notion: { clientId: "NOTION_CONNECTOR_CLIENT_ID", clientSecret: "NOTION_CONNECTOR_CLIENT_SECRET" },
    stripe: { clientId: "STRIPE_CONNECTOR_CLIENT_ID", clientSecret: "STRIPE_CONNECTOR_CLIENT_SECRET" },
    supabase: { clientId: "SUPABASE_CONNECTOR_CLIENT_ID", clientSecret: "SUPABASE_CONNECTOR_CLIENT_SECRET" },
    vercel: { clientId: "VERCEL_CONNECTOR_CLIENT_ID", clientSecret: "VERCEL_CONNECTOR_CLIENT_SECRET" },
};

export function loadProviderOAuthSecret(provider: string): ProviderOAuthSecret {
    const names = PROVIDER_ENV[provider];
    if (!names) throw new ProviderSecretError("Provider secret mapping is unavailable.");
    const clientId = process.env[names.clientId]?.trim();
    const clientSecret = process.env[names.clientSecret]?.trim();
    if (!clientId || !clientSecret) {
        throw new ProviderSecretError("Provider OAuth credentials are not configured.");
    }
    return { clientId, clientSecret };
}

export function providerCredentialEnvironment(provider: string) {
    return PROVIDER_ENV[provider] || null;
}

export class ProviderSecretError extends Error {}
