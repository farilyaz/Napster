import crypto from "node:crypto";

export type ConnectorToolContext = {
    connectorKey: string;
    connectorAccountId: string;
    providerAccountId: string;
    accessToken: string;
    grantedScopes: string[];
    requestId: string;
    idempotencyKey: string;
    confirmed: boolean;
};

export type ConnectorToolAdapter = {
    key: string;
    execute(input: Record<string, unknown>, context: ConnectorToolContext): Promise<unknown>;
};

const adapters = new Map<string, ConnectorToolAdapter>();

export function registerConnectorAdapter(adapter: ConnectorToolAdapter) {
    if (!/^[a-z][a-z0-9-]{1,63}\.[a-z][a-z0-9_]{1,127}$/.test(adapter.key)) {
        throw new ConnectorSdkError("invalid_adapter", "Connector adapter key is invalid.", false);
    }
    if (adapters.has(adapter.key)) {
        throw new ConnectorSdkError("duplicate_adapter", "Connector adapter is already registered.", false);
    }
    adapters.set(adapter.key, adapter);
}

export function connectorAdapter(key: string) {
    const adapter = adapters.get(key);
    if (!adapter) throw new ConnectorSdkError("adapter_unavailable", "Connector adapter is unavailable.", false);
    return adapter;
}

export function hasConnectorAdapter(key: string) {
    return adapters.has(key);
}

export function createExecutionIdentity(requestId?: string, idempotencyKey?: string) {
    return {
        requestId: requestId || crypto.randomUUID(),
        idempotencyKey: idempotencyKey || crypto.randomUUID(),
    };
}

export async function withConnectorRetry<T>(
    operation: () => Promise<T>,
    options: { attempts?: number; baseDelayMs?: number } = {}
) {
    const attempts = Math.min(Math.max(options.attempts || 3, 1), 5);
    const baseDelayMs = Math.min(Math.max(options.baseDelayMs || 200, 1), 5_000);
    let lastError: unknown;
    for (let attempt = 1; attempt <= attempts; attempt += 1) {
        try {
            return await operation();
        } catch (error) {
            lastError = error;
            if (!(error instanceof ConnectorSdkError) || !error.retryable || attempt === attempts) throw error;
            await new Promise((resolve) => setTimeout(resolve, baseDelayMs * 2 ** (attempt - 1)));
        }
    }
    throw lastError;
}

export class ConnectorSdkError extends Error {
    constructor(
        public readonly code: string,
        message: string,
        public readonly retryable: boolean,
        public readonly status?: number
    ) {
        super(message);
    }
}

export function providerHttpError(status: number, retryAfter?: string | null) {
    if (status === 401 || status === 403) {
        return new ConnectorSdkError("provider_authorization_failed", "Provider authorization is no longer valid.", false, status);
    }
    if (status === 429) {
        const suffix = retryAfter ? ` Retry after ${retryAfter}.` : "";
        return new ConnectorSdkError("provider_rate_limited", `Provider rate limit exceeded.${suffix}`, true, status);
    }
    if (status >= 500) {
        return new ConnectorSdkError("provider_unavailable", "Provider is temporarily unavailable.", true, status);
    }
    return new ConnectorSdkError("provider_request_failed", "Provider rejected the connector request.", false, status);
}
