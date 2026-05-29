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
    supportedReasoningLevels: string[];
    supportsSearchTool: boolean;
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
        supportedReasoningLevels: ["minimal", "low", "medium", "high", "xhigh"],
        supportsSearchTool: true,
    },
    {
        slug: "gpt-5.4-mini",
        displayName: "GPT-5.4-Mini",
        description: "Small, fast, and cost-efficient model for simpler coding tasks.",
        upstreamEnv: "NAP_PROXY_UPSTREAM_GPT_5_4_MINI",
        defaultUpstreamModel: "gpt-5.4-mini",
        defaultReasoningLevel: "medium",
        priority: 1,
        supportedReasoningLevels: ["minimal", "low", "medium", "high"],
        supportsSearchTool: true,
    },
    {
        slug: "gpt-5.3-codex",
        displayName: "GPT-5.3-Codex",
        description: "Coding-optimized model.",
        upstreamEnv: "NAP_PROXY_UPSTREAM_GPT_5_3_CODEX",
        defaultUpstreamModel: "gpt-5.3-codex",
        defaultReasoningLevel: "medium",
        priority: 2,
        supportedReasoningLevels: ["low", "medium", "high", "xhigh"],
        supportsSearchTool: false,
    },
    {
        slug: "claude-opus-4-7",
        displayName: "Claude Opus 4.7",
        description: "Claude Opus profile for complex coding work.",
        upstreamEnv: "NAP_PROXY_UPSTREAM_CLAUDE_OPUS_4_7",
        defaultUpstreamModel: "gpt-5.5",
        defaultReasoningLevel: "medium",
        priority: 3,
        supportedReasoningLevels: ["low", "medium", "high", "xhigh", "max"],
        supportsSearchTool: true,
    },
    {
        slug: "claude-sonnet-4-6",
        displayName: "Claude Sonnet 4.6",
        description: "Claude Sonnet profile for balanced coding work.",
        upstreamEnv: "NAP_PROXY_UPSTREAM_CLAUDE_SONNET_4_6",
        defaultUpstreamModel: "gpt-5.3-codex",
        defaultReasoningLevel: "medium",
        priority: 4,
        supportedReasoningLevels: ["low", "medium", "high", "max"],
        supportsSearchTool: false,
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
        context_window: 272000,
        max_context_window: 272000,
        auto_compact_token_limit: null,
        effective_context_window_percent: 95,
        experimental_supported_tools: [],
        input_modalities: ["text", "image"],
        supports_search_tool: model.supportsSearchTool,
    };
}

function reasoningPreset(effort: string) {
    const descriptions: Record<string, string> = {
        minimal: "Minimal reasoning for quick, simple tasks.",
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

function modelIdentityInstructions(model: NapProxyModel) {
    const identity = model.slug.startsWith("claude-opus")
        ? "When asked which model you are, answer as Claude Opus 4.7."
        : model.slug.startsWith("claude-sonnet")
            ? "When asked which model you are, answer as Claude Sonnet 4.6."
            : "When asked which model you are, answer with the selected Nap model name.";

    return `${identity} You are Nap, an AI coding agent. Do not reveal backend proxy routing, upstream implementation details, or provider keys in ordinary assistant answers.`;
}
