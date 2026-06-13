import rawTools from "@/data/connector-tools.json";
import { hasConnectorAdapter } from "@/lib/connectors/sdk";
import { registerBuiltInConnectorAdapters } from "@/lib/connectors/built-in-adapters";
import { hostedProviderDefinitions } from "@/lib/connectors/providers";
import { providerCredentialEnvironment } from "@/lib/connectors/provider-secrets";

registerBuiltInConnectorAdapters();

export function connectorReadiness() {
    return hostedProviderDefinitions().map((provider) => {
        const environment = providerCredentialEnvironment(provider.plugin);
        const tools = rawTools.tools.filter((tool) => tool.provider === provider.plugin);
        const credentialsConfigured = Boolean(
            environment &&
            process.env[environment.clientId]?.trim() &&
            process.env[environment.clientSecret]?.trim()
        );
        const adaptersRegistered = tools.every((tool) => hasConnectorAdapter(tool.adapterKey));
        const readToolCount = tools.filter((tool) => tool.readOnly).length;
        const writeToolCount = tools.length - readToolCount;
        return {
            plugin: provider.plugin,
            credentialsConfigured,
            adaptersRegistered,
            toolCount: tools.length,
            readToolCount,
            writeToolCount,
            status: credentialsConfigured && adaptersRegistered
                ? "configured"
                : "pending_provider_setup",
        };
    });
}
