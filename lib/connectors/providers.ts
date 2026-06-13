export type HostedProviderDefinition = {
    plugin: string;
    authorizationUrl: string;
    tokenUrl: string;
    revocationUrl: string | null;
    identityUrl: string;
    identityIdField: string;
    identityDisplayNameField: string | null;
    identityMethod?: "GET" | "POST";
    identityBody?: string;
    identityRootField?: string;
    identityHeaders?: Record<string, string>;
    scopes: string[];
    extraAuthorizationParams?: Record<string, string>;
    tokenClientAuth?: "client_secret_post" | "client_secret_basic";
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
    plugin: "vercel",
    authorizationUrl: "https://vercel.com/integrations/nap/new",
    tokenUrl: "https://api.vercel.com/v2/oauth/access_token",
    revocationUrl: null,
    identityUrl: "https://api.vercel.com/v2/user",
    identityIdField: "id",
    identityDisplayNameField: "username",
    identityRootField: "user",
    scopes: [],
});

defineProvider({
    plugin: "supabase",
    authorizationUrl: "https://api.supabase.com/v1/oauth/authorize",
    tokenUrl: "https://api.supabase.com/v1/oauth/token",
    revocationUrl: null,
    identityUrl: "https://api.supabase.com/v1/organizations",
    identityIdField: "id",
    identityDisplayNameField: "name",
    identityRootField: "0",
    scopes: [],
    tokenClientAuth: "client_secret_basic",
});

defineProvider({
    plugin: "stripe",
    authorizationUrl: "https://connect.stripe.com/oauth/authorize",
    tokenUrl: "https://connect.stripe.com/oauth/token",
    revocationUrl: "https://connect.stripe.com/oauth/deauthorize",
    identityUrl: "https://api.stripe.com/v1/account",
    identityIdField: "id",
    identityDisplayNameField: "display_name",
    scopes: ["read_write"],
});

defineProvider({
    plugin: "notion",
    authorizationUrl: "https://api.notion.com/v1/oauth/authorize",
    tokenUrl: "https://api.notion.com/v1/oauth/token",
    revocationUrl: null,
    identityUrl: "https://api.notion.com/v1/users/me",
    identityIdField: "id",
    identityDisplayNameField: "name",
    identityHeaders: { "Notion-Version": "2025-09-03" },
    scopes: [],
    extraAuthorizationParams: { owner: "user" },
});

defineProvider({
    plugin: "linear",
    authorizationUrl: "https://linear.app/oauth/authorize",
    tokenUrl: "https://api.linear.app/oauth/token",
    revocationUrl: "https://api.linear.app/oauth/revoke",
    identityUrl: "https://api.linear.app/graphql",
    identityIdField: "id",
    identityDisplayNameField: "email",
    identityMethod: "POST",
    identityBody: JSON.stringify({ query: "query NapViewer { viewer { id email } }" }),
    identityRootField: "data.viewer",
    scopes: ["read", "write", "issues:create", "comments:create"],
});

defineProvider({
    plugin: "figma",
    authorizationUrl: "https://www.figma.com/oauth",
    tokenUrl: "https://api.figma.com/v1/oauth/token",
    revocationUrl: null,
    identityUrl: "https://api.figma.com/v1/me",
    identityIdField: "id",
    identityDisplayNameField: "handle",
    scopes: [
        "current_user:read",
        "file_content:read",
        "file_metadata:read",
        "file_comments:read",
        "file_comments:write",
        "library_content:read",
        "library_assets:read",
    ],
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
