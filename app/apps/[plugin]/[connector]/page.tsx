import { pluginCertification } from "@/lib/marketplace/certification";
import { pluginScopeEntry } from "@/lib/marketplace/scope";
import ConnectorAuthorizeButton from "./connector-authorize-button";
import Link from "next/link";
import { notFound } from "next/navigation";

const NAP_CONNECTOR_KEY = /^nap_connector_[a-f0-9]{16}$/;
const LEGACY_SOURCE_CONNECTOR_KEY = /^(connector|asdk_app)_[a-f0-9]{32}$/;

export default async function ConnectorSetupPage({
    params,
}: {
    params: Promise<{ plugin: string; connector: string }>;
}) {
    const { plugin, connector } = await params;
    const scope = pluginScopeEntry(plugin);
    const certification = pluginCertification(plugin);
    if (
        !scope ||
        scope.status !== "included" ||
        !certification ||
        !isConnectorPageKey(connector)
    ) {
        notFound();
    }

    const available = certification.status === "certified";
    const canAuthorize = available && NAP_CONNECTOR_KEY.test(connector);

    return (
        <main className="site-x-padding flex min-h-screen items-center justify-center bg-black py-16 text-white">
            <section className="w-full max-w-2xl border border-white/15 bg-[#0b0b0b] p-8">
                <div className="mb-8 flex items-center justify-between gap-4 border-b border-white/10 pb-5">
                    <div>
                        <p className="text-sm text-white/50">Nap Apps</p>
                        <h1 className="mt-1 text-3xl font-semibold capitalize">{plugin.replaceAll("-", " ")}</h1>
                    </div>
                    <span className="border border-white/15 px-3 py-1 text-xs text-white/60">
                        {available ? "Available" : certification.status === "pending_provider_setup" ? "Provider setup required" : "Pending verification"}
                    </span>
                </div>

                {canAuthorize ? (
                    <div>
                        <h2 className="text-xl font-semibold">Connect your account</h2>
                        <p className="mt-3 text-white/65">
                            Continue with the provider&apos;s official authorization flow. Nap stores credentials encrypted and requests only the approved permissions.
                        </p>
                        <ConnectorAuthorizeButton
                            connector={connector}
                            returnUri={`https://nap-code.com/apps/${plugin}/${connector}`}
                        />
                    </div>
                ) : (
                    <div>
                        <h2 className="text-xl font-semibold">Integration not available yet</h2>
                        <p className="mt-3 text-white/65">
                            Nap has not completed the official provider setup for this integration. Add the Nap-owned provider app, approved scopes, server secrets, adapter, and tool schemas before enabling authentication.
                        </p>
                    </div>
                )}

                <div className="mt-8 border-t border-white/10 pt-5 text-sm text-white/50">
                    <Link href="/dashboard" className="underline underline-offset-4">
                        Return to dashboard
                    </Link>
                </div>
            </section>
        </main>
    );
}

function isConnectorPageKey(connector: string) {
    return NAP_CONNECTOR_KEY.test(connector) || LEGACY_SOURCE_CONNECTOR_KEY.test(connector);
}
