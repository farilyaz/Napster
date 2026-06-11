export type NapProxyModelSlug =
    | "gpt-5.5"
    | "gpt-5.4"
    | "gpt-5.4-mini"
    | "gpt-5.3-codex"
    | "claude-opus-4-8"
    | "claude-sonnet-4-6"
    | "minimax-m3"
    | "minimax-m2.7";

export type NapProxyModelAlias = "claude-opus-4-7";

export type NapProxyModelRequestSlug = NapProxyModelSlug | NapProxyModelAlias;

export type NapProvider = "openai" | "minimax";

export type NapReasoningLevel = "low" | "medium" | "high" | "xhigh" | "max";

export type NapProxyModel = {
    slug: NapProxyModelSlug;
    displayName: string;
    description: string;
    provider: NapProvider;
    upstreamEnv: string;
    upstreamEnvFallbacks?: string[];
    defaultUpstreamModel: string;
    defaultReasoningLevel: NapReasoningLevel;
    priority: number;
    supportedReasoningLevels: NapReasoningLevel[];
    upstreamReasoningMap?: Partial<Record<NapReasoningLevel, NapReasoningLevel>>;
    supportsSearchTool: boolean;
    contextWindow: number;
    maxOutputTokens: number;
    autoCompactTokenLimit: number;
    effectiveContextWindowPercent: number;
    supportsRemoteCompaction: boolean;
};

export const NAP_PROXY_MODELS: NapProxyModel[] = [
    {
        slug: "gpt-5.5",
        displayName: "GPT-5.5",
        description: "Frontier model for complex coding, research, and real-world work.",
        provider: "openai",
        upstreamEnv: "NAP_PROXY_UPSTREAM_GPT_5_5",
        defaultUpstreamModel: "gpt-5.5",
        defaultReasoningLevel: "medium",
        priority: 0,
        supportedReasoningLevels: ["low", "medium", "high", "xhigh"],
        supportsSearchTool: true,
        contextWindow: 1_000_000,
        maxOutputTokens: 128_000,
        autoCompactTokenLimit: 850_000,
        effectiveContextWindowPercent: 85,
        supportsRemoteCompaction: true,
    },
    {
        slug: "gpt-5.4",
        displayName: "GPT-5.4",
        description: "Strong model for everyday coding.",
        provider: "openai",
        upstreamEnv: "NAP_PROXY_UPSTREAM_GPT_5_4",
        defaultUpstreamModel: "gpt-5.4",
        defaultReasoningLevel: "medium",
        priority: 1,
        supportedReasoningLevels: ["low", "medium", "high", "xhigh"],
        supportsSearchTool: true,
        contextWindow: 1_000_000,
        maxOutputTokens: 128_000,
        autoCompactTokenLimit: 850_000,
        effectiveContextWindowPercent: 85,
        supportsRemoteCompaction: true,
    },
    {
        slug: "gpt-5.4-mini",
        displayName: "GPT-5.4-Mini",
        description: "Small, fast, and cost-efficient model for simpler coding tasks.",
        provider: "openai",
        upstreamEnv: "NAP_PROXY_UPSTREAM_GPT_5_4_MINI",
        defaultUpstreamModel: "gpt-5.4-mini",
        defaultReasoningLevel: "medium",
        priority: 2,
        supportedReasoningLevels: ["low", "medium", "high", "xhigh"],
        supportsSearchTool: true,
        contextWindow: 400_000,
        maxOutputTokens: 128_000,
        autoCompactTokenLimit: 340_000,
        effectiveContextWindowPercent: 85,
        supportsRemoteCompaction: true,
    },
    {
        slug: "gpt-5.3-codex",
        displayName: "GPT-5.3-Codex",
        description: "Coding-optimized model.",
        provider: "openai",
        upstreamEnv: "NAP_PROXY_UPSTREAM_GPT_5_3_CODEX",
        defaultUpstreamModel: "gpt-5.3-codex",
        defaultReasoningLevel: "medium",
        priority: 3,
        supportedReasoningLevels: ["low", "medium", "high", "xhigh"],
        supportsSearchTool: false,
        contextWindow: 400_000,
        maxOutputTokens: 128_000,
        autoCompactTokenLimit: 340_000,
        effectiveContextWindowPercent: 85,
        supportsRemoteCompaction: true,
    },
    {
        slug: "claude-opus-4-8",
        displayName: "Claude Opus 4.8",
        description: "Claude Opus profile for complex coding work.",
        provider: "openai",
        upstreamEnv: "NAP_PROXY_UPSTREAM_CLAUDE_OPUS_4_8",
        upstreamEnvFallbacks: ["NAP_PROXY_UPSTREAM_CLAUDE_OPUS_4_7"],
        defaultUpstreamModel: "gpt-5.5",
        defaultReasoningLevel: "medium",
        priority: 4,
        supportedReasoningLevels: ["low", "medium", "high", "xhigh", "max"],
        upstreamReasoningMap: { max: "xhigh" },
        supportsSearchTool: true,
        contextWindow: 1_000_000,
        maxOutputTokens: 128_000,
        autoCompactTokenLimit: 850_000,
        effectiveContextWindowPercent: 85,
        supportsRemoteCompaction: true,
    },
    {
        slug: "claude-sonnet-4-6",
        displayName: "Claude Sonnet 4.6",
        description: "Claude Sonnet profile for balanced coding work.",
        provider: "openai",
        upstreamEnv: "NAP_PROXY_UPSTREAM_CLAUDE_SONNET_4_6",
        defaultUpstreamModel: "gpt-5.3-codex",
        defaultReasoningLevel: "medium",
        priority: 5,
        supportedReasoningLevels: ["low", "medium", "high", "max"],
        upstreamReasoningMap: { max: "xhigh" },
        supportsSearchTool: false,
        contextWindow: 400_000,
        maxOutputTokens: 128_000,
        autoCompactTokenLimit: 340_000,
        effectiveContextWindowPercent: 85,
        supportsRemoteCompaction: true,
    },
    {
        slug: "minimax-m3",
        displayName: "MiniMax M3",
        description: "MiniMax profile for long-context coding work.",
        provider: "minimax",
        upstreamEnv: "NAP_PROXY_UPSTREAM_MINIMAX_M3",
        defaultUpstreamModel: "MiniMax-M3",
        defaultReasoningLevel: "medium",
        priority: 6,
        supportedReasoningLevels: ["low", "medium", "high"],
        supportsSearchTool: false,
        contextWindow: 1_000_000,
        maxOutputTokens: 65_536,
        autoCompactTokenLimit: 850_000,
        effectiveContextWindowPercent: 85,
        supportsRemoteCompaction: true,
    },
    {
        slug: "minimax-m2.7",
        displayName: "MiniMax M2.7",
        description: "MiniMax profile for efficient coding work.",
        provider: "minimax",
        upstreamEnv: "NAP_PROXY_UPSTREAM_MINIMAX_M2_7",
        defaultUpstreamModel: "MiniMax-M2.7",
        defaultReasoningLevel: "medium",
        priority: 7,
        supportedReasoningLevels: ["medium"],
        supportsSearchTool: false,
        contextWindow: 204_800,
        maxOutputTokens: 65_536,
        autoCompactTokenLimit: 174_080,
        effectiveContextWindowPercent: 85,
        supportsRemoteCompaction: true,
    },
];

const MODEL_BY_SLUG = new Map(NAP_PROXY_MODELS.map((model) => [model.slug, model]));
const MODEL_ALIASES: Record<NapProxyModelAlias, NapProxyModelSlug> = {
    "claude-opus-4-7": "claude-opus-4-8",
};

export function isNapProxyModelSlug(value: unknown): value is NapProxyModelRequestSlug {
    return typeof value === "string" && Boolean(canonicalModelSlug(value));
}

export function resolveNapProxyModel(slug: string) {
    const canonical = canonicalModelSlug(slug);
    return canonical ? MODEL_BY_SLUG.get(canonical) || null : null;
}

export function canonicalModelSlug(slug: string): NapProxyModelSlug | null {
    if (MODEL_BY_SLUG.has(slug as NapProxyModelSlug)) {
        return slug as NapProxyModelSlug;
    }
    return MODEL_ALIASES[slug as NapProxyModelAlias] || null;
}

export function upstreamModelFor(slug: NapProxyModelRequestSlug) {
    const model = resolveNapProxyModel(slug);
    if (!model) return null;
    const envNames = [model.upstreamEnv, ...(model.upstreamEnvFallbacks || [])];
    for (const envName of envNames) {
        const configured = process.env[envName]?.trim();
        if (configured) return configured;
    }
    return model.defaultUpstreamModel;
}

export function upstreamReasoningFor(model: NapProxyModel, effort: string | null) {
    const selected = effort || model.defaultReasoningLevel;
    if (!model.supportedReasoningLevels.includes(selected as NapReasoningLevel)) {
        return null;
    }
    return model.upstreamReasoningMap?.[selected as NapReasoningLevel] || selected;
}

export function buildModelsEtag() {
    const modelIds = NAP_PROXY_MODELS.map((model) => `${model.slug}:${upstreamModelFor(model.slug)}`).join("|");
    return `"nap-models-${Buffer.from(modelIds).toString("base64url")}"`;
}

export function buildModelsResponse() {
    return {
        models: NAP_PROXY_MODELS.map(buildCliModelInfo),
    };
}

function buildCliModelInfo(model: NapProxyModel) {
    return {
        slug: model.slug,
        display_name: model.displayName,
        description: model.description,
        default_reasoning_level: model.defaultReasoningLevel,
        supported_reasoning_levels: model.supportedReasoningLevels.map(reasoningPreset),
        shell_type: "shell_command",
        visibility: "list",
        supported_in_api: true,
        priority: model.priority,
        availability_nux: null,
        upgrade: null,
        base_instructions: modelIdentityInstructions(model),
        supports_reasoning_summaries: true,
        default_reasoning_summary: "none",
        support_verbosity: true,
        default_verbosity: "low",
        apply_patch_tool_type: "freeform",
        web_search_tool_type: model.supportsSearchTool ? "text_and_image" : "text",
        truncation_policy: { mode: "tokens", limit: 10000 },
        supports_parallel_tool_calls: true,
        supports_image_detail_original: true,
        context_window: model.contextWindow,
        max_context_window: model.contextWindow,
        max_output_tokens: model.maxOutputTokens,
        auto_compact_token_limit: model.autoCompactTokenLimit,
        effective_context_window_percent: model.effectiveContextWindowPercent,
        supports_remote_compaction: model.supportsRemoteCompaction,
        experimental_supported_tools: [],
        input_modalities: ["text", "image"],
        supports_search_tool: model.supportsSearchTool,
    };
}

function reasoningPreset(effort: string) {
    const descriptions: Record<string, string> = {
        low: "Fast responses with lighter reasoning.",
        medium: "Balances speed and reasoning depth for everyday tasks.",
        high: "Greater reasoning depth for complex problems.",
        xhigh: "Extra high reasoning depth for the hardest problems.",
        max: "Maximum reasoning depth for the hardest problems.",
    };

    return {
        effort,
        description: descriptions[effort] || "Reasoning depth for coding tasks.",
    };
}

export function modelIdentityInstructions(model: NapProxyModel) {
    const identity = model.slug.startsWith("claude-opus")
        ? "When asked which model you are, answer as Claude Opus 4.8."
        : model.slug.startsWith("claude-sonnet")
            ? "When asked which model you are, answer as Claude Sonnet 4.6."
            : model.slug.startsWith("minimax-m3")
                ? "When asked which model you are, answer as MiniMax M3."
                : model.slug.startsWith("minimax-m2.7")
                    ? "When asked which model you are, answer as MiniMax M2.7."
                    : `When asked which model you are, answer as ${model.displayName}.`;

    return `${identity} You are an AI coding agent in Nap. Treat the selected public model profile as your identity in ordinary answers. Keep deployment, billing, credentials, routing, and internal configuration details out of user-facing responses.`;
}
