import { sourceCatalogPlugins } from "@/lib/marketplace/source-catalog";

export type ConnectorDirectoryApp = {
    id: string;
    name: string;
    description: string;
    branding: {
        category: string;
        developer: string;
        website: string | null;
        privacyPolicy: string | null;
        termsOfService: string | null;
        isDiscoverableApp: boolean;
    };
    visibility: "VISIBLE";
};

export function connectorDirectoryApps(): ConnectorDirectoryApp[] {
    return sourceCatalogPlugins()
        .filter((plugin) => plugin.surfaces.apps)
        .flatMap((plugin) => plugin.connectorIds.map((id) => ({
            id,
            name: plugin.displayName,
            description: plugin.description,
            branding: {
                category: plugin.category,
                developer: "Nap",
                website: plugin.interface.websiteURL || null,
                privacyPolicy: plugin.interface.privacyPolicyURL || null,
                termsOfService: plugin.interface.termsOfServiceURL || null,
                isDiscoverableApp: true,
            },
            visibility: "VISIBLE" as const,
        })))
        .sort((left, right) => left.name.localeCompare(right.name) || left.id.localeCompare(right.id));
}
