export type NapProxyModelSlug =
    | "gpt-5.5"
    | "gpt-5.4-mini"
    | "gpt-5.3-codex"
    | "claude-opus-4-7"
    | "claude-sonnet-4-6";

export type NapProxyModel = {
    slug: NapProxyModelSlug;
    displayName: string;
    description: string;
    upstreamEnv: string;
    defaultUpstreamModel: string;
    defaultReasoningLevel: "medium";
    priority: number;
};

export const NAP_PROXY_MODELS: NapProxyModel[] = [
    {
        slug: "gpt-5.5",
        displayName: "GPT-5.5",
        description: "Frontier model for complex coding, research, and real-world work.",
        upstreamEnv: "NAP_PROXY_UPSTREAM_GPT_5_5",
        defaultUpstreamModel: "gpt-5.5",
        defaultReasoningLevel: "medium",
        priority: 0,
    },
    {
        slug: "gpt-5.4-mini",
        displayName: "GPT-5.4-Mini",
        description: "Small, fast, and cost-efficient model for simpler coding tasks.",
        upstreamEnv: "NAP_PROXY_UPSTREAM_GPT_5_4_MINI",
        defaultUpstreamModel: "gpt-5.4-mini",
        defaultReasoningLevel: "medium",
        priority: 1,
    },
    {
        slug: "gpt-5.3-codex",
        displayName: "GPT-5.3-Codex",
        description: "Coding-optimized model.",
        upstreamEnv: "NAP_PROXY_UPSTREAM_GPT_5_3_CODEX",
        defaultUpstreamModel: "gpt-5.3-codex",
        defaultReasoningLevel: "medium",
        priority: 2,
    },
    {
        slug: "claude-opus-4-7",
        displayName: "Claude Opus 4.7",
        description: "Claude Opus profile for complex coding work.",
        upstreamEnv: "NAP_PROXY_UPSTREAM_CLAUDE_OPUS_4_7",
        defaultUpstreamModel: "gpt-5.5",
        defaultReasoningLevel: "medium",
        priority: 3,
    },
    {
        slug: "claude-sonnet-4-6",
        displayName: "Claude Sonnet 4.6",
        description: "Claude Sonnet profile for balanced coding work.",
        upstreamEnv: "NAP_PROXY_UPSTREAM_CLAUDE_SONNET_4_6",
        defaultUpstreamModel: "gpt-5.3-codex",
        defaultReasoningLevel: "medium",
        priority: 4,
    },
];

const MODEL_BY_SLUG = new Map(NAP_PROXY_MODELS.map((model) => [model.slug, model]));

export function isNapProxyModelSlug(value: unknown): value is NapProxyModelSlug {
    return typeof value === "string" && MODEL_BY_SLUG.has(value as NapProxyModelSlug);
}

export function resolveNapProxyModel(slug: string) {
    return MODEL_BY_SLUG.get(slug as NapProxyModelSlug) || null;
}

export function upstreamModelFor(slug: NapProxyModelSlug) {
    const model = MODEL_BY_SLUG.get(slug);
    if (!model) return null;
    return process.env[model.upstreamEnv]?.trim() || model.defaultUpstreamModel;
}

export function buildModelsEtag() {
    const modelIds = NAP_PROXY_MODELS.map((model) => `${model.slug}:${upstreamModelFor(model.slug)}`).join("|");
    return `"nap-models-${Buffer.from(modelIds).toString("base64url")}"`;
}

export function buildModelsResponse() {
    return {
        models: NAP_PROXY_MODELS.map((model) => ({
            slug: model.slug,
            display_name: model.displayName,
            description: model.description,
            default_reasoning_level: model.defaultReasoningLevel,
            supported_reasoning_levels: [
                { effort: "none", description: "No reasoning effort for the fastest response." },
                { effort: "minimal", description: "Minimal reasoning for quick, simple tasks." },
                { effort: "low", description: "Fast responses with lighter reasoning." },
                { effort: "medium", description: "Balances speed and reasoning depth for everyday tasks." },
                { effort: "high", description: "Greater reasoning depth for complex problems." },
                { effort: "xhigh", description: "Extra high reasoning depth for the hardest problems." },
            ],
            visibility: "list",
            supported_in_api: true,
            priority: model.priority,
            input_modalities: ["text", "image"],
            context_window: 272000,
            max_context_window: 272000,
            supports_parallel_tool_calls: true,
            supports_reasoning_summaries: true,
            supports_search_tool: true,
        })),
    };
}
