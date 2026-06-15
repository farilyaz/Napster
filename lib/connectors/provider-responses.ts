export type ProviderTokenSet = {
    access_token: string;
    refresh_token?: string;
    token_type?: string;
    expires_in?: number;
    scope?: string;
};

export function parseProviderTokenResponse(
    provider: string,
    value: unknown,
    previousRefreshToken?: string
): ProviderTokenSet {
    if (!value || typeof value !== "object") throw new ProviderResponseError();
    const payload = value as Record<string, unknown>;
    if (payload.ok === false || typeof payload.error === "string") throw new ProviderResponseError();

    const accessToken = stringValue(payload.access_token);
    if (!accessToken) throw new ProviderResponseError();
    const refreshToken = stringValue(payload.refresh_token) || previousRefreshToken;
    const expiresIn = positiveNumber(payload.expires_in);
    const scope = normalizeScope(provider, payload.scope);

    return {
        access_token: accessToken,
        ...(refreshToken ? { refresh_token: refreshToken } : {}),
        ...(stringValue(payload.token_type) ? { token_type: stringValue(payload.token_type) } : {}),
        ...(expiresIn ? { expires_in: expiresIn } : {}),
        ...(scope ? { scope } : {}),
    };
}

export function parseGrantedScopes(provider: string, scope: string | undefined, requested: string[]) {
    if (!scope) return [...new Set(requested)].sort();
    const separator = provider === "linear" ? /[\s,]+/ : /\s+/;
    return [...new Set(scope.split(separator).map((entry) => entry.trim()).filter(Boolean))].sort();
}

export class ProviderResponseError extends Error {
    constructor() {
        super("Provider returned an invalid response.");
    }
}

function normalizeScope(provider: string, value: unknown) {
    if (Array.isArray(value)) {
        const scopes = value.filter((entry): entry is string => typeof entry === "string" && Boolean(entry));
        return scopes.length ? scopes.join(provider === "linear" ? "," : " ") : undefined;
    }
    return stringValue(value);
}

function stringValue(value: unknown) {
    return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function positiveNumber(value: unknown) {
    const parsed = typeof value === "number" ? value : typeof value === "string" ? Number(value) : NaN;
    return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;
}
