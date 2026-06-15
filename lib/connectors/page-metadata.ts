export type ConnectorPageMetadata = {
    plugin: string;
    connectorKey: string;
    name: string;
    provider: string;
    tagline: string;
    description: string;
    category: string;
    capabilities: "Reads" | "Writes";
    website: string;
    logo: string;
};

const CONNECTORS: ConnectorPageMetadata[] = [
    {
        plugin: "github",
        connectorKey: "nap_connector_4946c90d0bf73884",
        name: "GitHub",
        provider: "GitHub, Inc.",
        tagline: "Work with repositories, issues, and pull requests",
        description: "GitHub connects Nap to the repositories you authorize. Inspect repository context, review development activity, and create issues through confirmed actions without exposing your GitHub credentials to the CLI.",
        category: "Developer tools",
        capabilities: "Writes",
        website: "https://github.com",
        logo: "/plugins/github/logo.svg",
    },
    {
        plugin: "slack",
        connectorKey: "nap_connector_ffa836e7ff08311e",
        name: "Slack",
        provider: "Slack Technologies, LLC",
        tagline: "Read channels and send confirmed messages",
        description: "Slack brings team communication into Nap. Find channels, inspect the conversations available to the connected account, and send messages only after explicit confirmation.",
        category: "Communication",
        capabilities: "Writes",
        website: "https://slack.com",
        logo: "/plugins/slack/logo.svg",
    },
    {
        plugin: "google-drive",
        connectorKey: "nap_connector_f165194a7f14f959",
        name: "Google Drive",
        provider: "Google LLC",
        tagline: "Find project files and organize shared work",
        description: "Google Drive gives Nap access to files selected through Google’s official authorization flow. Search file metadata and create folders while keeping refresh tokens encrypted on Nap’s servers.",
        category: "Productivity",
        capabilities: "Writes",
        website: "https://drive.google.com",
        logo: "/plugins/google-drive/logo.svg",
    },
    {
        plugin: "figma",
        connectorKey: "nap_connector_a243179642ad160b",
        name: "Figma",
        provider: "Figma, Inc.",
        tagline: "Bring design context into implementation work",
        description: "Figma connects design files and comments directly to Nap. Read authorized file context and post confirmed comments while using Figma’s official OAuth permissions.",
        category: "Design tools",
        capabilities: "Writes",
        website: "https://figma.com",
        logo: "/plugins/figma/logo.svg",
    },
    {
        plugin: "linear",
        connectorKey: "nap_connector_16ddcd84f5467cfb",
        name: "Linear",
        provider: "Linear Orbit, Inc.",
        tagline: "Inspect issues and create development work",
        description: "Linear connects Nap to the workspaces you approve. Query issue context and create confirmed issues through Linear’s official GraphQL API.",
        category: "Productivity",
        capabilities: "Writes",
        website: "https://linear.app",
        logo: "/plugins/linear/logo.svg",
    },
    {
        plugin: "notion",
        connectorKey: "nap_connector_d7dc648ac74a9c54",
        name: "Notion",
        provider: "Notion Labs, Inc.",
        tagline: "Search documentation and create project pages",
        description: "Notion lets Nap work with the pages explicitly shared during connection. Search workspace knowledge and create confirmed pages without granting access to unrelated content.",
        category: "Productivity",
        capabilities: "Writes",
        website: "https://notion.so",
        logo: "/plugins/notion/logo.svg",
    },
    {
        plugin: "supabase",
        connectorKey: "nap_connector_b67f1c64a461c9a4",
        name: "Supabase",
        provider: "Supabase, Inc.",
        tagline: "Inspect projects from your Supabase organizations",
        description: "Supabase provides Nap with read-only project discovery through the official Management API. Database passwords and service-role credentials are never requested by this connector.",
        category: "Developer tools",
        capabilities: "Reads",
        website: "https://supabase.com",
        logo: "/plugins/supabase/logo.svg",
    },
    {
        plugin: "vercel",
        connectorKey: "nap_connector_15bec18756299e32",
        name: "Vercel",
        provider: "Vercel Inc.",
        tagline: "Build and deploy web apps and agents",
        description: "Vercel’s MCP brings your projects and deployments directly into Nap. Inspect project state and create confirmed deployments through your authorized Vercel integration without leaving chat.",
        category: "Developer tools",
        capabilities: "Writes",
        website: "https://vercel.com",
        logo: "/plugins/vercel/logo.png",
    },
];

const BY_PLUGIN = new Map(CONNECTORS.map((connector) => [connector.plugin, connector]));

export function connectorPageMetadata(plugin: string) {
    return BY_PLUGIN.get(plugin) || null;
}

export function connectorPageMetadataList() {
    return [...CONNECTORS];
}
