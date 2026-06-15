"use client";

import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { useCallback, useEffect, useState } from "react";

type Props = {
    connector: string;
    returnUri: string;
};

type ConnectorAccount = {
    id: string;
    displayName: string | null;
    status: string;
    scopes: string[];
    health: "ready" | "awaiting_certification" | "reconnect_required";
    toolCount: number;
};

export default function ConnectorAuthorizeButton({ connector, returnUri }: Props) {
    const [account, setAccount] = useState<ConnectorAccount | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);

    const browserToken = useCallback(async () => {
        const supabase = createSupabaseBrowserClient();
        const { data, error: sessionError } = await supabase.auth.getSession();
        if (sessionError) throw new Error("Website login expired.");
        return data.session?.access_token || null;
    }, []);

    const loadAccount = useCallback(async () => {
        const accessToken = await browserToken();
        if (!accessToken) {
            setLoading(false);
            return;
        }
        const response = await fetch(`/v1/connectors/${encodeURIComponent(connector)}/account`, {
            headers: { Authorization: `Bearer ${accessToken}`, "X-Nap-Auth-Mode": "browser" },
            cache: "no-store",
        });
        const payload = await response.json() as { connected?: boolean; account?: ConnectorAccount; error?: { message?: string } };
        if (!response.ok) throw new Error(payload.error?.message || "Could not load connector account.");
        setAccount(payload.account || null);
        setLoading(false);
    }, [browserToken, connector]);

    useEffect(() => {
        const callbackState = new URLSearchParams(window.location.search).get("connector");
        if (callbackState === "denied") setError("Provider access was not approved.");
        loadAccount().catch((loadError) => {
            setError(loadError instanceof Error ? loadError.message : "Could not load connector account.");
            setLoading(false);
        });
    }, [loadAccount]);

    async function authorize() {
        setError(null);
        setLoading(true);
        try {
            const accessToken = await browserToken();
            if (!accessToken) {
                const next = encodeURIComponent(window.location.href);
                window.location.assign(`/login?next=${next}`);
                return;
            }
            const response = await fetch(`/v1/connectors/${encodeURIComponent(connector)}/oauth/start`, {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${accessToken}`,
                    "Content-Type": "application/json",
                    "X-Nap-Auth-Mode": "browser",
                },
                body: JSON.stringify({ returnUri }),
            });
            const payload = await response.json() as { authorizationUrl?: string; error?: { message?: string } };
            if (!response.ok || !payload.authorizationUrl) {
                throw new Error(payload.error?.message || "Could not start provider authorization.");
            }
            window.location.assign(payload.authorizationUrl);
        } catch (authorizationError) {
            setError(authorizationError instanceof Error ? authorizationError.message : "Could not start provider authorization.");
            setLoading(false);
        }
    }

    async function revoke() {
        if (!account) return;
        setError(null);
        setLoading(true);
        try {
            const accessToken = await browserToken();
            if (!accessToken) throw new Error("Website login expired.");
            const response = await fetch(`/v1/connectors/accounts/${encodeURIComponent(account.id)}/revoke`, {
                method: "POST",
                headers: { Authorization: `Bearer ${accessToken}`, "X-Nap-Auth-Mode": "browser" },
            });
            if (!response.ok) {
                const payload = await response.json() as { error?: { message?: string } };
                throw new Error(payload.error?.message || "Could not revoke provider access.");
            }
            setAccount(null);
            setLoading(false);
        } catch (revocationError) {
            setError(revocationError instanceof Error ? revocationError.message : "Could not revoke provider access.");
            setLoading(false);
        }
    }

    const connected = account?.status === "active";
    return (
        <div className="mt-6 flex min-h-[76px] flex-col items-center">
            <button
                className="h-[41px] min-w-[115px] rounded-full bg-white px-6 text-[14.5px] font-semibold tracking-[-0.29px] text-black transition-colors hover:bg-[#e8e8e8] disabled:cursor-wait disabled:opacity-60"
                type="button"
                disabled={loading}
                onClick={authorize}
            >
                {loading ? "Loading..." : connected ? "Reconnect" : "Connect"}
            </button>
            {connected ? (
                <div className="mt-3 flex items-center gap-3 text-[12px] text-[#999]">
                    <span>{account.displayName || "Connected account"} · {account.toolCount} tools · {healthLabel(account.health)}</span>
                    <button className="text-white underline underline-offset-4" type="button" disabled={loading} onClick={revoke}>Revoke</button>
                </div>
            ) : null}
            {error ? <p className="mt-3 text-sm text-red-300" role="alert">{error}</p> : null}
        </div>
    );
}

function healthLabel(health: ConnectorAccount["health"]) {
    if (health === "ready") return "ready";
    if (health === "awaiting_certification") return "connected, tools pending";
    return "reconnect required";
}
