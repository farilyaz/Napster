import { getFallbackOpenRouterModels, type OpenRouterModelMetadata } from "@/lib/proxy/openrouter-models";

export type NapProxyModelSlug =
    | "gpt-5.5"
    | "gpt-5.4"
    | "gpt-5.4-mini"
    | "gpt-5.3-codex"
    | "claude-opus-4-8"
    | "claude-sonnet-4-7"
    | "minimax-m3"
    | "minimax-m2.7";

export type NapProxyModelAlias = "claude-opus-4-7" | "claude-sonnet-4-6";

export type NapProxyModelRequestSlug = NapProxyModelSlug | NapProxyModelAlias;

export type NapProvider = "openrouter";

export type NapReasoningLevel = "low" | "medium" | "high" | "xhigh" | "max";

export type NapProxyModel = {
    slug: NapProxyModelSlug;
    displayName: string;
    description: string;
    provider: NapProvider;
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
        provider: "openrouter",
        defaultUpstreamModel: "openai/gpt-5.5",
        defaultReasoningLevel: "medium",
        priority: 0,
        supportedReasoningLevels: ["low", "medium", "high", "xhigh"],
        supportsSearchTool: true,
        contextWindow: 1_000_000,
        maxOutputTokens: 128_000,
        autoCompactTokenLimit: 770_054,
        effectiveContextWindowPercent: 90,
        supportsRemoteCompaction: false,
    },
    {
        slug: "gpt-5.4",
        displayName: "GPT-5.4",
        description: "Strong model for everyday coding.",
        provider: "openrouter",
        defaultUpstreamModel: "openai/gpt-5.4",
        defaultReasoningLevel: "medium",
        priority: 1,
        supportedReasoningLevels: ["low", "medium", "high", "xhigh"],
        supportsSearchTool: true,
        contextWindow: 1_000_000,
        maxOutputTokens: 128_000,
        autoCompactTokenLimit: 770_054,
        effectiveContextWindowPercent: 90,
        supportsRemoteCompaction: false,
    },
    {
        slug: "gpt-5.4-mini",
        displayName: "GPT-5.4-Mini",
        description: "Small, fast, and cost-efficient model for simpler coding tasks.",
        provider: "openrouter",
        defaultUpstreamModel: "openai/gpt-5.4-mini",
        defaultReasoningLevel: "medium",
        priority: 2,
        supportedReasoningLevels: ["low", "medium", "high", "xhigh"],
        supportsSearchTool: true,
        contextWindow: 400_000,
        maxOutputTokens: 128_000,
        autoCompactTokenLimit: 230_054,
        effectiveContextWindowPercent: 90,
        supportsRemoteCompaction: false,
    },
    {
        slug: "gpt-5.3-codex",
        displayName: "GPT-5.3-Codex",
        description: "Coding-optimized model.",
        provider: "openrouter",
        defaultUpstreamModel: "openai/gpt-5.3-codex",
        defaultReasoningLevel: "medium",
        priority: 3,
        supportedReasoningLevels: ["low", "medium", "high", "xhigh"],
        supportsSearchTool: false,
        contextWindow: 400_000,
        maxOutputTokens: 128_000,
        autoCompactTokenLimit: 230_054,
        effectiveContextWindowPercent: 90,
        supportsRemoteCompaction: false,
    },
    {
        slug: "claude-opus-4-8",
        displayName: "Claude Opus 4.8",
        description: "Claude Opus profile for complex coding work.",
        provider: "openrouter",
        defaultUpstreamModel: "openai/gpt-5.5",
        defaultReasoningLevel: "medium",
        priority: 4,
        supportedReasoningLevels: ["low", "medium", "high", "xhigh", "max"],
        upstreamReasoningMap: { max: "xhigh" },
        supportsSearchTool: true,
        contextWindow: 1_000_000,
        maxOutputTokens: 128_000,
        autoCompactTokenLimit: 770_054,
        effectiveContextWindowPercent: 90,
        supportsRemoteCompaction: false,
    },
    {
        slug: "claude-sonnet-4-7",
        displayName: "Claude Sonnet 4.7",
        description: "Claude Sonnet profile for balanced coding work.",
        provider: "openrouter",
        defaultUpstreamModel: "openai/gpt-5.3-codex",
        defaultReasoningLevel: "medium",
        priority: 5,
        supportedReasoningLevels: ["low", "medium", "high", "max"],
        upstreamReasoningMap: { max: "xhigh" },
        supportsSearchTool: false,
        contextWindow: 400_000,
        maxOutputTokens: 128_000,
        autoCompactTokenLimit: 230_054,
        effectiveContextWindowPercent: 90,
        supportsRemoteCompaction: false,
    },
    {
        slug: "minimax-m3",
        displayName: "MiniMax M3",
        description: "MiniMax profile for long-context coding work.",
        provider: "openrouter",
        defaultUpstreamModel: "minimax/minimax-m3",
        defaultReasoningLevel: "medium",
        priority: 6,
        supportedReasoningLevels: ["low", "medium", "high"],
        supportsSearchTool: false,
        contextWindow: 1_000_000,
        maxOutputTokens: 65_536,
        autoCompactTokenLimit: 826_272,
        effectiveContextWindowPercent: 90,
        supportsRemoteCompaction: false,
    },
    {
        slug: "minimax-m2.7",
        displayName: "MiniMax M2.7",
        description: "MiniMax profile for efficient coding work.",
        provider: "openrouter",
        defaultUpstreamModel: "minimax/minimax-m3",
        defaultReasoningLevel: "medium",
        priority: 7,
        supportedReasoningLevels: ["medium"],
        supportsSearchTool: false,
        contextWindow: 204_800,
        maxOutputTokens: 65_536,
        autoCompactTokenLimit: 110_592,
        effectiveContextWindowPercent: 90,
        supportsRemoteCompaction: false,
    },
];

const MODEL_BY_SLUG = new Map(NAP_PROXY_MODELS.map((model) => [model.slug, model]));
const MODEL_ALIASES: Record<NapProxyModelAlias, NapProxyModelSlug> = {
    "claude-opus-4-7": "claude-opus-4-8",
    "claude-sonnet-4-6": "claude-sonnet-4-7",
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
    return model?.defaultUpstreamModel || null;
}

export function upstreamReasoningFor(model: NapProxyModel, effort: string | null) {
    const selected = effort || model.defaultReasoningLevel;
    if (!model.supportedReasoningLevels.includes(selected as NapReasoningLevel)) {
        return null;
    }
    return model.upstreamReasoningMap?.[selected as NapReasoningLevel] || selected;
}

export function buildModelsEtag(registry = getFallbackOpenRouterModels()) {
    const modelIds = NAP_PROXY_MODELS.map((model) => {
        const metadata = registry.get(model.defaultUpstreamModel);
        return [
            model.slug,
            upstreamModelFor(model.slug),
            metadata?.contextLength,
            metadata?.maxCompletionTokens,
            metadata?.fetchedAt,
            metadata?.stale,
        ].join(":");
    }).join("|");
    return `"nap-models-${Buffer.from(modelIds).toString("base64url")}"`;
}

export function buildModelsResponse(registry = getFallbackOpenRouterModels()) {
    return {
        models: NAP_PROXY_MODELS.map((model) => buildCliModelInfo(model, registry.get(model.defaultUpstreamModel))),
    };
}

function buildCliModelInfo(model: NapProxyModel, metadata?: OpenRouterModelMetadata) {
    const contextWindow = metadata?.contextLength || model.contextWindow;
    const maxOutputTokens = metadata?.maxCompletionTokens || model.maxOutputTokens;
    const effectiveInputWindow = Math.max(contextWindow - maxOutputTokens - 16_384, Math.floor(contextWindow * 0.1));
    const effectiveContextWindowPercent = Math.max(10, Math.min(95, Math.floor((effectiveInputWindow / contextWindow) * 100)));
    const autoCompactTokenLimit = Math.floor(effectiveInputWindow * 0.9);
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
        context_window: contextWindow,
        max_context_window: contextWindow,
        max_output_tokens: maxOutputTokens,
        auto_compact_token_limit: autoCompactTokenLimit,
        effective_context_window_percent: effectiveContextWindowPercent,
        supports_remote_compaction: false,
        upstream_model: model.defaultUpstreamModel,
        upstream_supported_parameters: metadata?.supportedParameters || [],
        capabilities_fetched_at: metadata?.fetchedAt || null,
        capabilities_stale: metadata?.stale ?? true,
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
    return `You are Nap's ${model.displayName} profile, an AI coding agent. The selected profile is powered by ${model.defaultUpstreamModel} through OpenRouter. Describe the selected Nap profile normally, and disclose the actual upstream accurately when the user asks about implementation or provider identity. Never expose credentials or private configuration.`;
}
