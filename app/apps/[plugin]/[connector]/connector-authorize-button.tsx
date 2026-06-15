"use client";

import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { useState } from "react";

type Props = {
    connector: string;
    returnUri: string;
};

export default function ConnectorAuthorizeButton({ connector, returnUri }: Props) {
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    async function authorize() {
        setError(null);
        setLoading(true);
        try {
            const supabase = createSupabaseBrowserClient();
            const { data, error: sessionError } = await supabase.auth.getSession();
            const accessToken = data.session?.access_token;
            if (sessionError || !accessToken) {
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
            const payload = await response.json() as {
                authorizationUrl?: string;
                error?: { message?: string };
            };
            if (!response.ok || !payload.authorizationUrl) {
                throw new Error(payload.error?.message || "Could not start provider authorization.");
            }

            window.location.assign(payload.authorizationUrl);
        } catch (authorizationError) {
            setError(
                authorizationError instanceof Error
                    ? authorizationError.message
                    : "Could not start provider authorization."
            );
            setLoading(false);
        }
    }

    return (
        <div className="mt-6 flex flex-col items-center">
            <button
                className="h-[41px] min-w-[115px] rounded-full bg-white px-6 text-[14.5px] font-semibold tracking-[-0.29px] text-black transition-colors hover:bg-[#e8e8e8] disabled:cursor-wait disabled:opacity-60"
                type="button"
                disabled={loading}
                onClick={authorize}
            >
                {loading ? "Opening..." : "Connect"}
            </button>
            {error ? <p className="mt-3 text-sm text-red-300" role="alert">{error}</p> : null}
        </div>
    );
}
