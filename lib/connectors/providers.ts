export type HostedProviderDefinition = {
    plugin: string;
    authorizationUrl: string;
    tokenUrl: string;
    revocationUrl: string | null;
    identityUrl: string;
    identityIdField: string;
    identityDisplayNameField: string | null;
    scopes: string[];
    extraAuthorizationParams?: Record<string, string>;
};

const providers = new Map<string, HostedProviderDefinition>();

export function hostedProviderDefinition(plugin: string) {
    return providers.get(plugin) || null;
}

export function hostedProviderDefinitions() {
    return [...providers.values()].sort((left, right) => left.plugin.localeCompare(right.plugin));
}

function defineProvider(definition: HostedProviderDefinition) {
    if (providers.has(definition.plugin)) throw new Error(`Duplicate hosted provider ${definition.plugin}.`);
    for (const endpoint of [definition.authorizationUrl, definition.tokenUrl, definition.identityUrl]) {
        if (new URL(endpoint).protocol !== "https:") throw new Error(`Hosted provider ${definition.plugin} has an unsafe endpoint.`);
    }
    providers.set(definition.plugin, definition);
}

defineProvider({
    plugin: "github",
    authorizationUrl: "https://github.com/login/oauth/authorize",
    tokenUrl: "https://github.com/login/oauth/access_token",
    revocationUrl: null,
    identityUrl: "https://api.github.com/user",
    identityIdField: "id",
    identityDisplayNameField: "login",
    scopes: [],
});

defineProvider({
    plugin: "google-drive",
    authorizationUrl: "https://accounts.google.com/o/oauth2/v2/auth",
    tokenUrl: "https://oauth2.googleapis.com/token",
    revocationUrl: "https://oauth2.googleapis.com/revoke",
    identityUrl: "https://www.googleapis.com/oauth2/v2/userinfo",
    identityIdField: "id",
    identityDisplayNameField: "email",
    scopes: [
        "openid",
        "email",
        "https://www.googleapis.com/auth/drive.metadata.readonly",
        "https://www.googleapis.com/auth/drive.file",
    ],
    extraAuthorizationParams: { access_type: "offline", prompt: "consent" },
});

defineProvider({
    plugin: "slack",
    authorizationUrl: "https://slack.com/oauth/v2/authorize",
    tokenUrl: "https://slack.com/api/oauth.v2.access",
    revocationUrl: "https://slack.com/api/auth.revoke",
    identityUrl: "https://slack.com/api/auth.test",
    identityIdField: "user_id",
    identityDisplayNameField: "user",
    scopes: ["channels:read", "channels:history", "chat:write", "users:read"],
});
