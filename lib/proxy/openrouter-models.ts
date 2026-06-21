import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export type OpenRouterModelMetadata = {
    id: string;
    contextLength: number;
    maxCompletionTokens: number;
    supportedParameters: string[];
    promptPricePerToken: number;
    completionPricePerToken: number;
    cachedPromptPricePerToken: number;
    fetchedAt: string;
    stale: boolean;
};

type OpenRouterModelResponse = {
    data?: Array<{
        id?: unknown;
        context_length?: unknown;
        supported_parameters?: unknown;
        pricing?: Record<string, unknown>;
        top_provider?: Record<string, unknown>;
    }>;
};

const FALLBACK_MODELS: Record<string, Omit<OpenRouterModelMetadata, "fetchedAt" | "stale">> = {
    "openai/gpt-5.5": fallback("openai/gpt-5.5", 1_050_000, 128_000),
    "openai/gpt-5.4": fallback("openai/gpt-5.4", 1_050_000, 128_000),
    "openai/gpt-5.4-mini": fallback("openai/gpt-5.4-mini", 400_000, 128_000),
    "openai/gpt-5.3-codex": fallback("openai/gpt-5.3-codex", 400_000, 128_000),
    "minimax/minimax-m3": fallback("minimax/minimax-m3", 1_048_576, 512_000),
};

const CACHE_TTL_MS = 5 * 60 * 1000;
let cached: { expiresAt: number; models: Map<string, OpenRouterModelMetadata> } | null = null;
let refreshPromise: Promise<Map<string, OpenRouterModelMetadata>> | null = null;

export async function getOpenRouterModelRegistry(options: { force?: boolean } = {}) {
    if (!options.force && cached && cached.expiresAt > Date.now()) return cached.models;
    if (!refreshPromise) {
        refreshPromise = refreshOpenRouterModels().finally(() => {
            refreshPromise = null;
        });
    }
    return refreshPromise;
}

export function getFallbackOpenRouterModels() {
    return fallbackRegistry();
}

async function refreshOpenRouterModels() {
    try {
        const base = (process.env.OPENROUTER_BASE_URL?.trim() || "https://openrouter.ai/api/v1").replace(/\/$/, "");
        const headers = new Headers({ Accept: "application/json" });
        const key = process.env.OPENROUTER_API_KEY?.trim();
        if (key) headers.set("Authorization", `Bearer ${key}`);
        const response = await fetch(`${base}/models`, { headers, cache: "no-store", signal: AbortSignal.timeout(10_000) });
        if (!response.ok) throw new Error(`openrouter_models_http_${response.status}`);
        const payload = await response.json() as OpenRouterModelResponse;
        const fetchedAt = new Date().toISOString();
        const models = new Map<string, OpenRouterModelMetadata>();
        for (const raw of payload.data || []) {
            const parsed = parseModel(raw, fetchedAt);
            if (parsed && FALLBACK_MODELS[parsed.id]) models.set(parsed.id, parsed);
        }
        for (const [id, fallbackModel] of fallbackRegistry()) {
            if (!models.has(id)) models.set(id, fallbackModel);
        }
        await persistRegistry(models).catch((error) => {
            console.error("OpenRouter model registry persistence failed", error instanceof Error ? error.message : error);
        });
        cached = { expiresAt: Date.now() + CACHE_TTL_MS, models };
        return models;
    } catch (error) {
        console.error("OpenRouter model registry refresh failed", error instanceof Error ? error.message : error);
        if (cached) return markRegistryStale(cached.models);
        const persisted = await loadPersistedRegistry().catch(() => null);
        if (persisted?.size) {
            cached = { expiresAt: Date.now() + CACHE_TTL_MS, models: persisted };
            return persisted;
        }
        return fallbackRegistry();
    }
}

async function persistRegistry(models: Map<string, OpenRouterModelMetadata>) {
    const admin = createSupabaseAdminClient();
    const rows = Array.from(models.values()).filter((model) => !model.stale).map((model) => ({
        model_id: model.id,
        metadata: model,
        fetched_at: model.fetchedAt,
    }));
    if (!rows.length) return;
    const { error } = await admin.from("openrouter_model_snapshots").upsert(rows, { onConflict: "model_id" });
    if (error) throw error;
}

async function loadPersistedRegistry() {
    const admin = createSupabaseAdminClient();
    const { data, error } = await admin
        .from("openrouter_model_snapshots")
        .select("model_id, metadata, fetched_at");
    if (error) throw error;
    const models = new Map<string, OpenRouterModelMetadata>();
    for (const row of data || []) {
        const raw = row.metadata as Partial<OpenRouterModelMetadata> | null;
        if (!raw || typeof row.model_id !== "string") continue;
        const fallbackModel = FALLBACK_MODELS[row.model_id];
        if (!fallbackModel) continue;
        models.set(row.model_id, {
            ...fallbackModel,
            ...raw,
            id: row.model_id,
            fetchedAt: typeof row.fetched_at === "string" ? row.fetched_at : raw.fetchedAt || new Date(0).toISOString(),
            stale: true,
        });
    }
    for (const [id, fallbackModel] of fallbackRegistry()) {
        if (!models.has(id)) models.set(id, fallbackModel);
    }
    return models;
}

function parseModel(raw: NonNullable<OpenRouterModelResponse["data"]>[number], fetchedAt: string): OpenRouterModelMetadata | null {
    if (typeof raw.id !== "string") return null;
    const contextLength = positiveInteger(raw.top_provider?.context_length) || positiveInteger(raw.context_length);
    const maxCompletionTokens = positiveInteger(raw.top_provider?.max_completion_tokens);
    if (!contextLength || !maxCompletionTokens) return null;
    return {
        id: raw.id,
        contextLength,
        maxCompletionTokens,
        supportedParameters: Array.isArray(raw.supported_parameters)
            ? raw.supported_parameters.filter((value): value is string => typeof value === "string")
            : [],
        promptPricePerToken: nonNegativeNumber(raw.pricing?.prompt),
        completionPricePerToken: nonNegativeNumber(raw.pricing?.completion),
        cachedPromptPricePerToken: nonNegativeNumber(raw.pricing?.input_cache_read),
        fetchedAt,
        stale: false,
    };
}

function fallback(id: string, contextLength: number, maxCompletionTokens: number) {
    return {
        id,
        contextLength,
        maxCompletionTokens,
        supportedParameters: ["max_tokens", "reasoning", "tools", "tool_choice"],
        promptPricePerToken: 0,
        completionPricePerToken: 0,
        cachedPromptPricePerToken: 0,
    };
}

function fallbackRegistry() {
    const fetchedAt = new Date(0).toISOString();
    return new Map(Object.entries(FALLBACK_MODELS).map(([id, model]) => [id, { ...model, fetchedAt, stale: true }]));
}

function markRegistryStale(models: Map<string, OpenRouterModelMetadata>) {
    return new Map(Array.from(models, ([id, model]) => [id, { ...model, stale: true }]));
}

function positiveInteger(value: unknown) {
    const parsed = typeof value === "number" ? value : Number(value);
    return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : 0;
}

function nonNegativeNumber(value: unknown) {
    const parsed = typeof value === "number" ? value : Number(value);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
}
