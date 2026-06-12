import { ProxyAuthError, readBearerToken } from "@/lib/proxy/auth";
import { createSupabaseAuthClient } from "@/lib/supabase/admin";

type BrowserAuthClient = ReturnType<typeof createSupabaseAuthClient>;

export type BrowserConnectorContext = {
    profileId: string;
    organizationId: null;
    email: string | null;
};

export async function authenticateBrowserConnectorRequest(
    request: Pick<Request, "headers">,
    authClient?: BrowserAuthClient
): Promise<BrowserConnectorContext> {
    const accessToken = readBearerToken(request);
    if (!accessToken) {
        throw new ProxyAuthError(401, "missing_authorization", "Login required.");
    }
    const client = authClient || createSupabaseAuthClient(accessToken);
    const { data, error } = await client.auth.getUser(accessToken);
    if (error || !data.user?.id) {
        throw new ProxyAuthError(401, "browser_session_invalid", "Website login expired.");
    }

    return {
        profileId: data.user.id,
        organizationId: null,
        email: data.user.email || null,
    };
}
