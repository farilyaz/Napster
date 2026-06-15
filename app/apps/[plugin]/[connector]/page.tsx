import { connectorPageMetadata } from "@/lib/connectors/page-metadata";
import { pluginCertification } from "@/lib/marketplace/certification";
import { readMarketplacePlugin } from "@/lib/marketplace/catalog";
import { pluginScopeEntry } from "@/lib/marketplace/scope";
import Link from "next/link";
import { notFound } from "next/navigation";
import ConnectorAuthorizeButton from "./connector-authorize-button";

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
    const metadata = connectorPageMetadata(plugin);
    if (
        !scope
        || scope.status !== "included"
        || scope.integrationType !== "hosted_connector"
        || !certification
        || !metadata
        || !isConnectorPageKey(connector)
    ) {
        notFound();
    }

    const marketplace = readMarketplacePlugin(plugin);
    const canAuthorize = certification.status === "configured" || certification.status === "certified";

    return (
        <main className="min-h-screen bg-black text-white">
            <div className="mx-auto flex min-h-[987px] w-full max-w-[1511px] flex-col px-5 sm:px-10 lg:px-[189px]">
                <nav className="flex h-[110px] items-center gap-3 text-[13px] font-medium">
                    <Link className="text-white transition-opacity hover:opacity-70" href="/plugins">
                        Plugins
                    </Link>
                    <span aria-hidden="true" className="text-[#555]">›</span>
                    <span className="text-[#6a6a6a]">{metadata.name}</span>
                </nav>

                <section className="flex flex-col items-center text-center">
                    <div className="mt-[60px] flex items-center justify-center gap-14 sm:gap-16">
                        <LogoTile label={`${metadata.name} logo`} src={metadata.logo} />
                        <div aria-hidden="true" className="flex gap-3">
                            {[0, 1, 2, 3].map((dot) => (
                                <span className="size-2 rounded-full bg-white" key={dot} />
                            ))}
                        </div>
                        <div className="flex size-[75px] items-center justify-center rounded-[20px] bg-[#151515]">
                            <span className="text-[20px] font-extrabold italic tracking-[-1.6px]">NAP</span>
                        </div>
                    </div>

                    <h1 className="mt-7 text-[25px] font-extrabold leading-[26px] tracking-[-0.5px]">
                        {metadata.name}
                    </h1>
                    <p className="mt-2 text-[14.5px] font-medium leading-[26px] tracking-[-0.29px]">
                        {metadata.tagline}
                    </p>

                    {canAuthorize ? (
                        <ConnectorAuthorizeButton
                            connector={metadata.connectorKey}
                            returnUri={`https://nap-code.com/apps/${plugin}/${metadata.connectorKey}`}
                        />
                    ) : (
                        <div className="mt-6 rounded-full border border-white/15 px-6 py-3 text-sm text-white/60">
                            Provider verification pending
                        </div>
                    )}

                    <p className="mt-[96px] max-w-[728px] text-[12.5px] leading-[18px] tracking-[-0.25px] text-white">
                        {metadata.description}
                    </p>
                </section>

                <section className="mx-auto mt-[52px] w-full max-w-[728px]">
                    <h2 className="mb-5 text-[14.5px] font-medium leading-[26px] tracking-[-0.29px]">
                        Information
                    </h2>
                    <dl className="overflow-hidden rounded-[10px] border border-[#2f2f2f] text-[12.5px] leading-5 tracking-[-0.25px]">
                        <InformationRow label="Provider" value={metadata.provider} />
                        <InformationRow label="Category" value={metadata.category} />
                        <InformationRow label="Capabilities" value={metadata.capabilities} />
                        <InformationRow label="Version" value={marketplace.version} />
                        <div className="grid min-h-10 grid-cols-[120px_1fr] items-center px-[15px] sm:grid-cols-[120px_1fr]">
                            <dt className="text-[#999]">Website</dt>
                            <dd>
                                <a
                                    aria-label={`Open ${metadata.name} website`}
                                    className="inline-flex text-white underline-offset-4 hover:underline"
                                    href={metadata.website}
                                    rel="noreferrer"
                                    target="_blank"
                                >
                                    ↗
                                </a>
                            </dd>
                        </div>
                    </dl>
                </section>

                <ConnectorFooter />
            </div>
        </main>
    );
}

function LogoTile({ label, src }: { label: string; src: string }) {
    return (
        <div className="flex size-[75px] items-center justify-center rounded-[20px] bg-[#151515]">
            {/* Provider assets are curated local marketplace assets, not remote hotlinks. */}
            <img alt={label} className="size-8 object-contain" src={src} />
        </div>
    );
}

function InformationRow({ label, value }: { label: string; value: string }) {
    return (
        <div className="grid min-h-10 grid-cols-[120px_1fr] items-center border-b border-[#202020] px-[15px]">
            <dt className="text-[#999]">{label}</dt>
            <dd className="text-white">{value}</dd>
        </div>
    );
}

function ConnectorFooter() {
    return (
        <footer className="mt-auto flex flex-col gap-5 border-t border-transparent pb-[28px] pt-20 text-[12.5px] font-medium tracking-[-0.1875px] text-[#555] lg:flex-row lg:items-center lg:justify-between">
            <span>Copyright © 2026 Nap Inc. All rights reserved.</span>
            <nav className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <Link href="/privacy">Privacy Policy</Link>
                <span className="text-[#222]">|</span>
                <Link href="/terms">Terms of Use</Link>
                <span className="text-[#222]">|</span>
                <Link href="/privacy">Data Usage</Link>
                <span className="text-[#222]">|</span>
                <Link href="/pricing">Pricing</Link>
                <span className="text-[#222]">|</span>
                <Link href="/enterprise">Enterprise</Link>
                <span className="text-[#222]">|</span>
                <a href="mailto:issues@nap-code.com">Issues</a>
            </nav>
            <span>8 Off Western Road, 400068, Mumbai, India.</span>
        </footer>
    );
}

function isConnectorPageKey(connector: string) {
    return NAP_CONNECTOR_KEY.test(connector) || LEGACY_SOURCE_CONNECTOR_KEY.test(connector);
}
