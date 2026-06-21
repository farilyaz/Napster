import assert from "node:assert/strict";
import crypto from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";
import { createTokenSet } from "../lib/auth/cli-oauth";
import { authenticateProxyRequest, proxyAuthErrorResponse, ProxyAuthError, verifyCliJwt } from "../lib/proxy/auth";
import { buildModelsEtag, buildModelsResponse, NAP_PROXY_MODELS } from "../lib/proxy/models";
import { calculateUsageCost, usageFromOpenAiResponse, type PricingRow } from "../lib/proxy/pricing";
import { fetchProviderResponse, providerCompactRequestConfig, providerConfigStatus, providerMeteringFromResponse, providerRequestConfig, providerRetryDelayMs, providerUsageFromResponse } from "../lib/proxy/providers";
import { prepareResponsesBody, ProxyRequestError } from "../lib/proxy/responses";
import { additionalReservationForReportedCost, authorizeProxyUsageReservation, hasProxyQuota, recordProxyUsage } from "../lib/proxy/usage";
import { buildUsageStatusPayload } from "../lib/proxy/usage-status";

function restoreEnv(name: string, value: string | undefined) {
    if (value === undefined) {
        delete process.env[name];
    } else {
        process.env[name] = value;
    }
}

test("hosted proxy exposes exactly the public Nap models", () => {
    const slugs = buildModelsResponse().models.map((model) => model.slug);
    assert.deepEqual(slugs, [
        "gpt-5.5",
        "gpt-5.4",
        "gpt-5.4-mini",
        "gpt-5.3-codex",
        "claude-opus-4-8",
        "claude-sonnet-4-7",
        "minimax-m3",
        "minimax-m2.7",
    ]);
});

test("hosted proxy catalog does not expose disabled reasoning levels", () => {
    for (const model of buildModelsResponse().models) {
        const efforts = model.supported_reasoning_levels.map((reasoning) => reasoning.effort);
        assert.equal(efforts.includes("minimal"), false, `${model.slug} must not expose minimal`);
        assert.equal(efforts.includes("none"), false, `${model.slug} must not expose none`);
        assert.ok(efforts.includes(model.default_reasoning_level), `${model.slug} default reasoning must be selectable`);
    }
});

test("hosted model limits derive compaction from refreshed upstream capacity", () => {
    const registry = new Map([["openai/gpt-5.5", {
        id: "openai/gpt-5.5",
        contextLength: 100_000,
        maxCompletionTokens: 10_000,
        supportedParameters: ["reasoning", "tools"],
        promptPricePerToken: 0.000001,
        completionPricePerToken: 0.000002,
        cachedPromptPricePerToken: 0,
        fetchedAt: "2026-06-21T00:00:00Z",
        stale: false,
    }]]);

    const model = buildModelsResponse(registry).models[0];
    assert.equal(model.context_window, 100_000);
    assert.equal(model.max_output_tokens, 10_000);
    assert.equal(model.auto_compact_token_limit, Math.floor((100_000 - 10_000 - 16_384) * 0.9));
    assert.equal(model.capabilities_stale, false);
    assert.notEqual(buildModelsEtag(registry), buildModelsEtag());
});

test("OpenRouter model snapshots are service-role-only last-known-good state", () => {
    const migration = readFileSync("supabase/migrations/202606210005_openrouter_model_snapshots.sql", "utf8");
    assert.match(migration, /enable row level security/i);
    assert.match(migration, /revoke all .* anon, authenticated/i);
    assert.match(migration, /grant all .* service_role/i);
});

test("hosted proxy pricing migration covers every configured upstream", () => {
    const migration = [
        "supabase/migrations/202606100001_sync_model_pricing.sql",
        "supabase/migrations/202606210001_openrouter_pricing.sql",
    ].map((path) => readFileSync(path, "utf8")).join("\n");
    const requiredUpstreams = new Set(NAP_PROXY_MODELS.map((model) => model.defaultUpstreamModel));

    for (const upstreamModel of requiredUpstreams) {
        assert.ok(
            migration.includes(`'${upstreamModel}'`),
            `missing pricing seed for ${upstreamModel}`
        );
    }
    assert.equal(
        /,\s*2\.0+\s*,\s*'2026-06-10T00:00:00Z'/.test(migration),
        false,
        "sync pricing must use the 1.25 retail multiplier"
    );
});

test("hosted usage RPC migrations default to 1.25 retail multiplier", () => {
    const usageRpcMigrations = [
        "supabase/migrations/202605280003_record_proxy_usage_rpc.sql",
        "supabase/migrations/202605300002_manual_grant_usage_rpc.sql",
    ];

    for (const path of usageRpcMigrations) {
        const migration = readFileSync(path, "utf8");
        assert.equal(
            migration.includes("coalesce((payload->>'retail_multiplier')::numeric, 2.0)"),
            false,
            `${path} must not default usage retail multiplier to 2.0`
        );
        assert.ok(
            migration.includes("coalesce((payload->>'retail_multiplier')::numeric, 1.25)"),
            `${path} must default usage retail multiplier to 1.25`
        );
    }
});

test("hosted usage schema defaults retail multiplier to 1.25", () => {
    const schemaMigrations = [
        "supabase/migrations/202605280001_usage_pricing.sql",
        "supabase/migrations/202605280002_usage_precision.sql",
        "supabase/migrations/202606110001_retail_multiplier_defaults.sql",
    ];

    for (const path of schemaMigrations) {
        const migration = readFileSync(path, "utf8");
        assert.ok(migration.includes("1.25"), `${path} must pin 1.25 retail metering`);
    }

    assert.equal(
        readFileSync("supabase/migrations/202605280001_usage_pricing.sql", "utf8").includes("default 2.0"),
        false
    );
    assert.equal(
        readFileSync("supabase/migrations/202605280002_usage_precision.sql", "utf8").includes("default 2.0"),
        false
    );
});

test("hosted backend docs stay aligned with sync catalog", () => {
    const docs = readFileSync("docs/api-backend.md", "utf8");

    for (const model of NAP_PROXY_MODELS) {
        assert.ok(docs.includes(model.slug), `docs missing public model ${model.slug}`);
    }
    assert.equal(docs.includes("claude-opus-4-7"), false);
    assert.equal(docs.includes("default `2.0`"), false);
});

test("hosted Claude profiles disclose their OpenRouter upstream accurately", () => {
    const models = buildModelsResponse().models.filter((model) => model.slug.startsWith("claude-"));

    assert.ok(models.length >= 2);
    for (const model of models) {
        assert.ok(model.base_instructions.includes(model.slug === "claude-opus-4-8" ? "Claude Opus 4.8" : "Claude Sonnet 4.7"));
        assert.match(model.base_instructions, /openai\/gpt-/);
        assert.match(model.base_instructions, /OpenRouter/);
    }
});

test("hosted proxy rewrites Claude profile slugs to locked OpenRouter upstreams", () => {
    const prepared = prepareResponsesBody({
        model: "claude-opus-4-8",
        reasoning: { effort: "max" },
        metadata: { caller: "test" },
        input: "hello",
    });

    assert.equal(prepared.publicModel, "claude-opus-4-8");
    assert.equal(prepared.upstreamModel, "openai/gpt-5.5");
    assert.equal(prepared.reasoningEffort, "max");
    assert.equal(prepared.body.model, "openai/gpt-5.5");
    assert.deepEqual(prepared.body.provider, {
        require_parameters: true,
        allow_fallbacks: true,
    });
    assert.deepEqual((prepared.body.reasoning as Record<string, unknown>), { effort: "xhigh" });
    assert.deepEqual(prepared.body.metadata, {
        caller: "test",
        nap_public_model: "claude-opus-4-8",
        nap_requested_model: "claude-opus-4-8",
        nap_model_profile: "Claude Opus 4.8",
    });
});

test("hosted proxy accepts legacy Claude Opus 4.7 slug as Opus 4.8", () => {
    const prepared = prepareResponsesBody({
        model: "claude-opus-4-7",
        reasoning: { effort: "xhigh" },
        input: "hello",
    });

    assert.equal(prepared.publicModel, "claude-opus-4-8");
    assert.equal(prepared.upstreamModel, "openai/gpt-5.5");
    assert.deepEqual((prepared.body.reasoning as Record<string, unknown>), { effort: "xhigh" });
    assert.deepEqual(prepared.body.metadata, {
        nap_public_model: "claude-opus-4-8",
        nap_requested_model: "claude-opus-4-7",
        nap_model_profile: "Claude Opus 4.8",
    });
    assert.match(String(prepared.body.instructions || ""), /Claude Opus 4\.8/);
});

test("hosted proxy maps Claude Sonnet max effort to xhigh upstream reasoning", () => {
    const prepared = prepareResponsesBody({
        model: "claude-sonnet-4-6",
        reasoning: { effort: "max" },
        input: "hello",
    });

    assert.equal(prepared.publicModel, "claude-sonnet-4-7");
    assert.equal(prepared.upstreamModel, "openai/gpt-5.3-codex");
    assert.equal(prepared.reasoningEffort, "max");
    assert.equal(prepared.body.model, "openai/gpt-5.3-codex");
    assert.deepEqual((prepared.body.reasoning as Record<string, unknown>), { effort: "xhigh" });
    assert.deepEqual(prepared.body.metadata, {
        nap_public_model: "claude-sonnet-4-7",
        nap_requested_model: "claude-sonnet-4-6",
        nap_model_profile: "Claude Sonnet 4.7",
    });
});

test("hosted proxy rejects removed model slugs", () => {
    assert.throws(
        () => prepareResponsesBody({ model: "gpt-5.3-nap", input: "hello" }),
        (error) => error instanceof ProxyRequestError && error.code === "unsupported_model"
    );
});

test("hosted proxy rejects unsupported reasoning levels", () => {
    assert.throws(
        () => prepareResponsesBody({ model: "gpt-5.4-mini", reasoning: { effort: "minimal" }, input: "hello" }),
        (error) => error instanceof ProxyRequestError && error.code === "unsupported_reasoning"
    );
});

test("hosted proxy clamps max output tokens to model cap", () => {
    const prepared = prepareResponsesBody({
        model: "gpt-5.3-codex",
        reasoning: { effort: "medium" },
        max_output_tokens: 999_999,
        input: "hello",
    });

    assert.equal(prepared.maxOutputTokens, 128_000);
    assert.equal(prepared.body.max_output_tokens, 128_000);
});

test("hosted proxy clamps output to refreshed upstream metadata", () => {
    const registry = new Map([["openai/gpt-5.5", {
        id: "openai/gpt-5.5",
        contextLength: 100_000,
        maxCompletionTokens: 12_345,
        supportedParameters: [],
        promptPricePerToken: 0,
        completionPricePerToken: 0,
        cachedPromptPricePerToken: 0,
        fetchedAt: "2026-06-21T00:00:00Z",
        stale: false,
    }]]);
    const prepared = prepareResponsesBody({ model: "gpt-5.5", max_output_tokens: 99_999 }, registry);
    assert.equal(prepared.body.max_output_tokens, 12_345);
    assert.equal(prepared.maxOutputTokens, 12_345);
});

test("hosted proxy prepares MiniMax profiles through OpenRouter", () => {
    const prepared = prepareResponsesBody({
        model: "minimax-m3",
        reasoning: { effort: "high" },
        input: "hello",
    });

    assert.equal(prepared.provider, "openrouter");
    assert.equal(prepared.publicModel, "minimax-m3");
    assert.equal(prepared.upstreamModel, "minimax/minimax-m3");
    assert.equal(prepared.body.model, "minimax/minimax-m3");
    assert.deepEqual((prepared.body.reasoning as Record<string, unknown>), { effort: "high" });
});

test("hosted proxy reports missing OpenRouter key with stable code", () => {
    const previousKey = process.env.OPENROUTER_API_KEY;
    delete process.env.OPENROUTER_API_KEY;

    assert.throws(
        () => providerRequestConfig("openrouter", new Request("https://api.nap-code.com/v1/responses") as never),
        (error) => error instanceof ProxyAuthError && error.code === "openrouter_key_missing"
    );

    restoreEnv("OPENROUTER_API_KEY", previousKey);
});

test("legacy compact transport uses regular OpenRouter Responses without exposing keys", () => {
    const previousKey = process.env.OPENROUTER_API_KEY;
    process.env.OPENROUTER_API_KEY = "openrouter-secret";
    const config = providerCompactRequestConfig("openrouter", new Request("https://api.nap-code.com/v1/responses/compact") as never);
    assert.equal(config.url, "https://openrouter.ai/api/v1/responses");
    assert.equal(config.headers.get("authorization"), "Bearer openrouter-secret");
    restoreEnv("OPENROUTER_API_KEY", previousKey);
});

test("hosted proxy provider health status redacts secrets", () => {
    const previousKey = process.env.OPENROUTER_API_KEY;
    process.env.OPENROUTER_API_KEY = "openrouter-secret";

    const status = providerConfigStatus();
    const serialized = JSON.stringify(status);

    assert.equal(status.openrouter.configured, true);
    assert.equal(status.openrouter.responsesUrl.endsWith("/responses"), true);
    assert.equal(serialized.includes("openrouter-secret"), false);
    restoreEnv("OPENROUTER_API_KEY", previousKey);
});

test("OpenRouter retry honors Retry-After and stops after a successful pre-stream response", async () => {
    const statuses = [429, 503, 200];
    const delays: number[] = [];
    const response = await fetchProviderResponse(
        { provider: "openrouter", url: "https://openrouter.test/responses", headers: new Headers() },
        "{}",
        {
            fetchImpl: async () => new Response("{}", {
                status: statuses.shift() || 500,
                headers: { "retry-after": "0.01" },
            }),
            sleep: async (milliseconds) => { delays.push(milliseconds); },
        }
    );
    assert.equal(response.status, 200);
    assert.deepEqual(delays, [10, 10]);
});

test("OpenRouter retry delay uses bounded exponential jitter without a server hint", () => {
    assert.equal(providerRetryDelayMs(new Headers(), 1, () => 0.5), 250);
    assert.equal(providerRetryDelayMs(new Headers(), 3, () => 0.5), 1000);
});

test("hosted proxy parses OpenRouter cache usage", () => {
    const usage = providerUsageFromResponse("openrouter", {
        usage: {
            input_tokens: 108,
            input_tokens_details: { cached_tokens: 14813 },
            output_tokens: 91,
            output_tokens_details: { reasoning_tokens: 12 },
        },
    });

    assert.deepEqual(usage, {
        inputTokens: 108,
        cachedInputTokens: 14813,
        uncachedInputTokens: 0,
        outputTokens: 91,
        reasoningOutputTokens: 12,
        totalTokens: 199,
    });
});

test("hosted proxy parses OpenRouter OpenAI-compatible cache usage", () => {
    const usage = providerUsageFromResponse("openrouter", {
        usage: {
            prompt_tokens: 2000,
            prompt_tokens_details: { cached_tokens: 1500 },
            completion_tokens: 400,
            completion_tokens_details: { reasoning_tokens: 100 },
            total_tokens: 2400,
        },
    });

    assert.deepEqual(usage, {
        inputTokens: 2000,
        cachedInputTokens: 1500,
        uncachedInputTokens: 500,
        outputTokens: 400,
        reasoningOutputTokens: 100,
        totalTokens: 2400,
    });
});

test("hosted proxy verifies CLI access token and session row", async () => {
    process.env.CLI_AUTH_JWT_SECRET = "x".repeat(32);
    const tokenSet = createTokenSet({ id: "profile-1", email: "user@example.com" }, "session-1");
    const request = new Request("https://api.nap-code.com/v1/models", {
        headers: { authorization: `Bearer ${tokenSet.access_token}` },
    });
    const admin = fakeAdminSession({
        id: "session-1",
        profile_id: "profile-1",
        organization_id: "org-1",
        revoked_at: null,
        refresh_token_expires_at: null,
        status: null,
    });

    const context = await authenticateProxyRequest(request, admin);
    assert.equal(context.profileId, "profile-1");
    assert.equal(context.cliSessionId, "session-1");
    assert.equal(context.organizationId, "org-1");
    assert.equal(context.email, "user@example.com");
});

test("hosted proxy reports expired CLI access tokens with stable code", () => {
    process.env.CLI_AUTH_JWT_SECRET = "x".repeat(32);
    const token = signJwt({
        iss: "https://www.nap-code.com",
        aud: "nap-cli",
        sub: "profile-1",
        exp: 99,
        typ: "access",
        nap: { profile_id: "profile-1", cli_session_id: "session-1" },
    });

    assert.throws(
        () => verifyCliJwt(token, 100),
        (error) => error instanceof Error && "code" in error && error.code === "token_expired"
    );
});

test("hosted proxy identifies CLI tokens that need a session upgrade", async () => {
    process.env.CLI_AUTH_JWT_SECRET = "x".repeat(32);
    const token = signJwt({
        iss: "https://www.nap-code.com",
        aud: "nap-cli",
        sub: "profile-1",
        exp: Math.floor(Date.now() / 1000) + 60,
        typ: "access",
        nap: { profile_id: "profile-1" },
    });
    const request = new Request("https://api.nap-code.com/v1/mcp/apps", {
        headers: { authorization: `Bearer ${token}` },
    });

    await assert.rejects(
        () => authenticateProxyRequest(request, fakeAdminSession({})),
        (error) => error instanceof ProxyAuthError && error.code === "session_upgrade_required"
    );
});

test("hosted proxy 401 errors include CLI recovery headers", async () => {
    const response = proxyAuthErrorResponse(new ProxyAuthError(401, "token_expired", "Nap CLI token expired."));
    const body = await response.json();

    assert.equal(response.status, 401);
    assert.equal(response.headers.get("x-nap-error-code"), "token_expired");
    assert.equal(response.headers.get("x-openai-authorization-error"), "token_expired");
    assert.equal(
        response.headers.get("www-authenticate"),
        'Bearer error="token_expired", error_description="Nap CLI authentication must be refreshed"'
    );
    assert.equal(body.error.code, "token_expired");
});

test("hosted proxy manual access errors expose stable codes", async () => {
    const response = proxyAuthErrorResponse(new ProxyAuthError(402, "access_required", "Nap hosted access is not active for this account."));
    const body = await response.json();

    assert.equal(response.status, 402);
    assert.equal(response.headers.get("x-nap-error-code"), "access_required");
    assert.equal(response.headers.get("x-openai-authorization-error"), null);
    assert.equal(body.error.code, "access_required");
    assert.equal(body.error.message, "Nap hosted access is not active for this account.");
});

test("hosted proxy accepts active manual access resolver result", async () => {
    const admin = fakeAccessResolver({
        allowed: true,
        reason: null,
        accountKind: "individual",
        accessGrantId: "grant-1",
        budgetCents: "500",
        usedCents: "125.5",
        remainingCents: "374.5",
        diagnostics: { access_grant_ok: true, balance_ok: true },
    });

    const quota = await hasProxyQuota(admin, "profile-1", "session-1");

    assert.equal(quota.allowed, true);
    assert.equal(quota.accessGrantId, "grant-1");
    assert.equal(quota.accountKind, "individual");
    assert.equal(quota.budgetCents, 500);
    assert.equal(quota.usedCents, 125.5);
    assert.equal(quota.remainingCents, 374.5);
});

test("hosted proxy preserves manual access resolver rejection reason", async () => {
    const admin = fakeAccessResolver({
        allowed: false,
        reason: "quota_exhausted",
        diagnostics: { access_grant_ok: true, balance_ok: false },
    });

    const quota = await hasProxyQuota(admin, "profile-1", "session-1");

    assert.equal(quota.allowed, false);
    assert.equal(quota.reason, "quota_exhausted");
    assert.deepEqual(quota.diagnostics, { access_grant_ok: true, balance_ok: false });
});

test("hosted proxy reports missing access resolver migration", async () => {
    const admin = fakeAccessResolver(null, {
        code: "PGRST202",
        message: "Could not find the function public.resolve_proxy_access in the schema cache",
    });

    const quota = await hasProxyQuota(admin, "profile-1", "session-1");

    assert.equal(quota.allowed, false);
    assert.equal(quota.reason, "access_schema_missing");
});

test("hosted proxy reserves retail usage before upstream calls", async () => {
    const captured: { payload?: Record<string, unknown> } = {};
    const admin = fakeReservationAdmin(captured);

    const reservation = await authorizeProxyUsageReservation(admin, {
        profileId: "profile-1",
        cliSessionId: "session-1",
        modelSlug: "gpt-5.3-codex",
        upstreamModel: "gpt-5.3-codex",
        body: { input: "hello world" },
        maxOutputTokens: 1000,
        requestId: "request-1",
    });

    assert.equal(reservation.allowed, true);
    assert.equal(reservation.reservationId, "reservation-1");
    assert.equal(reservation.accessGrantId, "grant-1");
    assert.equal(captured.payload?.profile_id, "profile-1");
    assert.equal(captured.payload?.cli_session_id, "session-1");
    assert.equal(captured.payload?.idempotency_key, "session-1:reserve:request-1");
    assert.equal(captured.payload?.public_model_slug, "gpt-5.3-codex");
    assert.equal(captured.payload?.upstream_model, "gpt-5.3-codex");
    assert.equal(captured.payload?.estimated_billable_cost_cents, reservation.estimatedBillableCostCents);
    assert.equal(reservation.estimatedBillableCostCents > 0, true);
    assert.equal((captured.payload?.metadata as Record<string, unknown>).retail_multiplier, 1.25);
});

test("hosted proxy reservation fails closed when pricing is missing", async () => {
    const reservation = await authorizeProxyUsageReservation(fakeMissingPricingAdmin(), {
        profileId: "profile-1",
        cliSessionId: "session-1",
        modelSlug: "gpt-5.3-codex",
        upstreamModel: "missing-model",
        body: { input: "hello" },
        maxOutputTokens: 128_000,
        requestId: "request-1",
    });

    assert.deepEqual(reservation, {
        allowed: false,
        reason: "pricing_not_configured",
        reservationId: null,
        accessGrantId: null,
        estimatedBillableCostCents: 0,
    });
});

test("hosted proxy reserves a bounded output tranche instead of the model maximum", async () => {
    const captured: { payload?: Record<string, unknown> } = {};
    await authorizeProxyUsageReservation(fakeReservationAdmin(captured), {
        profileId: "profile-1",
        cliSessionId: "session-1",
        modelSlug: "gpt-5.3-codex",
        upstreamModel: "gpt-5.3-codex",
        body: { input: "hello" },
        maxOutputTokens: 128_000,
        requestId: "request-large",
    });
    assert.equal((captured.payload?.metadata as Record<string, unknown>).estimated_output_tokens, 4096);
});

test("hosted proxy extends only the unreserved portion of exact retail cost", () => {
    assert.equal(additionalReservationForReportedCost(10, 8, 1.25), 4.5);
    assert.equal(additionalReservationForReportedCost(5, 10, 1.25), 0);
});

test("hosted usage status exposes plan usage without provider audit fields", () => {
    const payload = buildUsageStatusPayload({
        accessToken: "test-token",
        profileId: "profile-1",
        cliSessionId: "session-1",
        organizationId: "org-from-session",
        email: "user@example.com",
    }, {
        accountKind: "organization",
        accessGrantId: "grant-1",
        organizationId: "org-1",
        organizationMemberId: "member-1",
        seatLimit: 10,
        budgetCents: 10_000,
        usedCents: 2_500,
        remainingCents: 7_500,
    });

    assert.deepEqual(payload, {
        status: "ok",
        account: {
            accountKind: "organization",
            profileId: "profile-1",
            organizationId: "org-1",
            organizationMemberId: "member-1",
            accessGrantId: "grant-1",
            seatLimit: 10,
        },
        planUsage: {
            budgetCents: 10_000,
            usedCents: 2_500,
            remainingCents: 7_500,
        },
    });
    assert.equal(JSON.stringify(payload).includes("provider"), false);
});

test("canonical entitlement migration reports reserved spend and exact requests", () => {
    const migration = readFileSync("supabase/migrations/202606210004_canonical_entitlement.sql", "utf8");
    assert.match(migration, /usage_reserved_cents/);
    assert.match(migration, /sum\(exact_total_tokens\)/);
    assert.match(migration, /count\(\*\)/);
});

test("hosted proxy keeps exact and billable token counts identical", async () => {
    const captured: { payload?: Record<string, unknown> } = {};
    const admin = fakeUsageRecorderAdmin(captured);

    await recordProxyUsage(admin, {
        profileId: "profile-1",
        cliSessionId: "session-1",
        modelSlug: "gpt-5.3-codex",
        upstreamModel: "gpt-5.3-codex",
        reasoningEffort: "medium",
        usage: {
            inputTokens: 8,
            cachedInputTokens: 0,
            uncachedInputTokens: 8,
            outputTokens: 2,
            reasoningOutputTokens: 0,
            totalTokens: 10,
        },
        status: "success",
        durationMs: 25,
        requestId: "request-1",
    });

    assert.equal(captured.payload?.exact_total_tokens, 10);
    assert.equal(captured.payload?.billable_tokens, 10);
    assert.equal(captured.payload?.retail_multiplier, 1.25);
});

test("hosted proxy uses OpenRouter's exact reported generation cost", () => {
    const metering = providerMeteringFromResponse("openrouter", {
        id: "gen-123",
        usage: { prompt_tokens: 100, completion_tokens: 20, total_tokens: 120, cost: 0.012345 },
    });
    assert.equal(metering.generationId, "gen-123");
    assert.equal(metering.providerCostCents, 1.2345);
    assert.equal(metering.usage.totalTokens, 120);
});

test("hosted usage migrations include atomic cost-based finalization", () => {
    const migration = readFileSync("supabase/migrations/202606110002_cost_based_usage_finalization.sql", "utf8");

    assert.ok(migration.includes("finalize_proxy_usage_reservation"));
    assert.ok(migration.includes("usage_reserved_cents"));
    assert.equal(migration.includes("target_remaining_tokens"), false);
    assert.equal(migration.includes("remaining_tokens <= 0"), false);
});

test("hosted usage migration restores daily rollups from the event ledger", () => {
    const migration = readFileSync("supabase/migrations/202606210003_usage_rollup_trigger.sql", "utf8");
    assert.match(migration, /after insert on public\.usage_events/);
    assert.match(migration, /group by account_kind, profile_id, organization_id, created_at::date/);
    assert.equal(migration.includes("update public.individual_accounts"), false);
});

test("hosted proxy parses OpenAI usage token categories exactly", () => {
    const usage = usageFromOpenAiResponse({
        usage: {
            input_tokens: 1200,
            input_tokens_details: { cached_tokens: 200 },
            output_tokens: 300,
            output_tokens_details: { reasoning_tokens: 75 },
            total_tokens: 1500,
        },
    });

    assert.deepEqual(usage, {
        inputTokens: 1200,
        cachedInputTokens: 200,
        uncachedInputTokens: 1000,
        outputTokens: 300,
        reasoningOutputTokens: 75,
        totalTokens: 1500,
    });
});

test("hosted proxy applies default Nap retail multiplier to provider cost", () => {
    const previousMultiplier = process.env.NAP_USAGE_RETAIL_MULTIPLIER;
    delete process.env.NAP_USAGE_RETAIL_MULTIPLIER;
    const pricing: PricingRow = {
        id: "pricing-1",
        upstream_model: "gpt-5.5",
        service_tier: "standard",
        context_tier: "short",
        currency: "USD",
        input_cost_per_million_cents: 500,
        cached_input_cost_per_million_cents: 50,
        output_cost_per_million_cents: 3000,
        reasoning_output_cost_per_million_cents: null,
        retail_multiplier: 1.25,
    };

    const cost = calculateUsageCost({
        inputTokens: 1200,
        uncachedInputTokens: 1000,
        cachedInputTokens: 200,
        outputTokens: 300,
        reasoningOutputTokens: 75,
        totalTokens: 1500,
    }, pricing);

    assert.equal(cost.providerCostCents, 1.41);
    assert.equal(cost.billableCostCents, 1.7625);
    assert.equal(cost.retailMultiplier, 1.25);
    if (previousMultiplier === undefined) {
        delete process.env.NAP_USAGE_RETAIL_MULTIPLIER;
    } else {
        process.env.NAP_USAGE_RETAIL_MULTIPLIER = previousMultiplier;
    }
});

test("hosted proxy allows server-side retail multiplier override", () => {
    const previousMultiplier = process.env.NAP_USAGE_RETAIL_MULTIPLIER;
    process.env.NAP_USAGE_RETAIL_MULTIPLIER = "2.5";
    const pricing: PricingRow = {
        id: "pricing-1",
        upstream_model: "gpt-5.5",
        service_tier: "standard",
        context_tier: "short",
        currency: "USD",
        input_cost_per_million_cents: 500,
        cached_input_cost_per_million_cents: 50,
        output_cost_per_million_cents: 3000,
        reasoning_output_cost_per_million_cents: null,
        retail_multiplier: 1.25,
    };

    const cost = calculateUsageCost({
        inputTokens: 1000,
        uncachedInputTokens: 1000,
        cachedInputTokens: 0,
        outputTokens: 0,
        reasoningOutputTokens: 0,
        totalTokens: 1000,
    }, pricing);

    assert.equal(cost.providerCostCents, 0.5);
    assert.equal(cost.billableCostCents, 1.25);
    assert.equal(cost.retailMultiplier, 2.5);
    if (previousMultiplier === undefined) {
        delete process.env.NAP_USAGE_RETAIL_MULTIPLIER;
    } else {
        process.env.NAP_USAGE_RETAIL_MULTIPLIER = previousMultiplier;
    }
});

test("hosted proxy can price reasoning output separately", () => {
    const previousMultiplier = process.env.NAP_USAGE_RETAIL_MULTIPLIER;
    delete process.env.NAP_USAGE_RETAIL_MULTIPLIER;
    const pricing: PricingRow = {
        id: "pricing-1",
        upstream_model: "gpt-5.5",
        service_tier: "standard",
        context_tier: "short",
        currency: "USD",
        input_cost_per_million_cents: 500,
        cached_input_cost_per_million_cents: 50,
        output_cost_per_million_cents: 3000,
        reasoning_output_cost_per_million_cents: 4000,
        retail_multiplier: 1.25,
    };

    const cost = calculateUsageCost({
        inputTokens: 0,
        uncachedInputTokens: 0,
        cachedInputTokens: 0,
        outputTokens: 1000,
        reasoningOutputTokens: 250,
        totalTokens: 1000,
    }, pricing);

    assert.equal(cost.providerCostCents, 3.25);
    assert.equal(cost.billableCostCents, 4.0625);
    if (previousMultiplier === undefined) {
        delete process.env.NAP_USAGE_RETAIL_MULTIPLIER;
    } else {
        process.env.NAP_USAGE_RETAIL_MULTIPLIER = previousMultiplier;
    }
});

function fakeAdminSession(row: Record<string, unknown>) {
    return {
        from(table: string) {
            assert.equal(table, "cli_sessions");
            return {
                select() {
                    return this;
                },
                eq() {
                    return this;
                },
                async maybeSingle() {
                    return { data: row, error: null };
                },
            };
        },
    } as never;
}

function fakeAccessResolver(row: Record<string, unknown> | null, error: Record<string, unknown> | null = null) {
    return {
        rpc(name: string, args: Record<string, unknown>) {
            assert.equal(name, "resolve_proxy_entitlement");
            assert.deepEqual(args, {
                target_profile_id: "profile-1",
                target_cli_session_id: "session-1",
            });
            return {
                async single() {
                    return { data: row, error };
                },
            };
        },
        from(table: string) {
            assert.equal(table, "individual_accounts");
            return {
                select(columns: string) {
                    assert.equal(columns, "included_tokens, purchased_tokens, used_tokens, remaining_tokens");
                    return this;
                },
                eq(column: string, value: string) {
                    assert.equal(column, "profile_id");
                    assert.equal(value, "profile-1");
                    return this;
                },
                async maybeSingle() {
                    return {
                        data: {
                            included_tokens: 1000,
                            purchased_tokens: 0,
                            used_tokens: 100,
                            remaining_tokens: 900,
                        },
                        error: null,
                    };
                },
            };
        },
    } as never;
}

function fakeMissingPricingAdmin() {
    return {
        from(table: string) {
            assert.equal(table, "model_pricing");
            return {
                select() {
                    return this;
                },
                eq() {
                    return this;
                },
                in() {
                    return this;
                },
                order() {
                    return this;
                },
                async limit() {
                    return { data: [], error: null };
                },
            };
        },
    } as never;
}

function fakeReservationAdmin(captured: { payload?: Record<string, unknown> }) {
    const pricing: PricingRow = {
        id: "pricing-1",
        upstream_model: "gpt-5.3-codex",
        service_tier: "standard",
        context_tier: "short",
        currency: "USD",
        input_cost_per_million_cents: 500,
        cached_input_cost_per_million_cents: 50,
        output_cost_per_million_cents: 3000,
        reasoning_output_cost_per_million_cents: null,
        retail_multiplier: 1.25,
    };

    return {
        from(table: string) {
            assert.equal(table, "model_pricing");
            return {
                select() {
                    return this;
                },
                eq() {
                    return this;
                },
                in() {
                    return this;
                },
                order() {
                    return this;
                },
                async limit() {
                    return { data: [pricing], error: null };
                },
            };
        },
        rpc(name: string, args: Record<string, unknown>) {
            assert.equal(name, "authorize_proxy_usage");
            captured.payload = args.payload as Record<string, unknown>;
            return {
                async single() {
                    return {
                        data: {
                            allowed: true,
                            reservation_id: "reservation-1",
                            access_grant_id: "grant-1",
                            estimated_billable_cost_cents: captured.payload?.estimated_billable_cost_cents,
                        },
                        error: null,
                    };
                },
            };
        },
    } as never;
}

function fakeUsageRecorderAdmin(captured: { payload?: Record<string, unknown> }) {
    const pricing: PricingRow = {
        id: "pricing-1",
        upstream_model: "gpt-5.3-codex",
        service_tier: "standard",
        context_tier: "short",
        currency: "USD",
        input_cost_per_million_cents: 100,
        cached_input_cost_per_million_cents: 10,
        output_cost_per_million_cents: 100,
        reasoning_output_cost_per_million_cents: null,
        retail_multiplier: 1.25,
    };

    return {
        from(table: string) {
            assert.equal(table, "model_pricing");
            return {
                select() { return this; },
                eq() { return this; },
                in() { return this; },
                order() { return this; },
                async limit() {
                    return { data: [pricing], error: null };
                },
            };
        },
        rpc(name: string, args: Record<string, unknown>) {
            assert.equal(name, "record_proxy_usage_atomic");
            captured.payload = args.payload as Record<string, unknown>;
            return {
                async single() {
                    return { data: { usage_event_id: "event-1" }, error: null };
                },
            };
        },
    } as never;
}

function signJwt(payload: Record<string, unknown>) {
    const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
    const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
    const signature = crypto
        .createHmac("sha256", process.env.CLI_AUTH_JWT_SECRET || "")
        .update(`${header}.${body}`)
        .digest("base64url");
    return `${header}.${body}.${signature}`;
}
