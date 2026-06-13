import rawCertifications from "@/data/plugin-certifications.json";
import { includedPluginScopeEntries } from "@/lib/marketplace/scope";

export type CertificationStatus = "pending_provider_setup" | "configured" | "certified" | "blocked";
export type IntegrationType = "hosted_connector" | "official_mcp" | "local_skills";

export type PluginCertification = {
    plugin: string;
    status: CertificationStatus;
    integrationType: IntegrationType;
    officialDocsUrl: string | null;
    providerApplicationStatus: "not_registered" | "pending" | "approved" | "not_required";
    authMethods: string[];
    oauthScopes: string[];
    readTools: string[];
    writeTools: string[];
    webhookVerification: string | null;
    rateLimitPolicy: string | null;
    privacyPolicyUrl: string | null;
    termsUrl: string | null;
    dataRetentionPolicy: string | null;
    sandboxVerified: boolean;
    productionVerified: boolean;
    lastCompatibilityTestAt: string | null;
};

type CertificationRegistry = {
    schemaVersion: number;
    expectedCount: number;
    records: PluginCertification[];
};

const registry = validateCertificationRegistry(rawCertifications);
const certificationsByPlugin = new Map(registry.records.map((record) => [record.plugin, record]));

export function pluginCertification(pluginName: string) {
    return certificationsByPlugin.get(pluginName);
}

export function isPluginCertified(pluginName: string) {
    return pluginCertification(pluginName)?.status === "certified";
}

export function certifiedPluginNames() {
    return registry.records
        .filter((record) => record.status === "certified")
        .map((record) => record.plugin);
}

export function pluginCertifications() {
    return registry.records;
}

function validateCertificationRegistry(value: unknown): CertificationRegistry {
    if (!value || typeof value !== "object") {
        throw new Error("Plugin certification registry must be an object.");
    }
    const candidate = value as CertificationRegistry;
    if (candidate.schemaVersion !== 1 || !Array.isArray(candidate.records)) {
        throw new Error("Unsupported plugin certification registry schema.");
    }
    if (candidate.records.length !== candidate.expectedCount || candidate.expectedCount !== 35) {
        throw new Error("Plugin certification registry must contain exactly 35 records.");
    }

    const included = new Set(includedPluginScopeEntries().map((entry) => entry.plugin));
    const seen = new Set<string>();
    for (const record of candidate.records) {
        if (!included.has(record.plugin)) {
            throw new Error(`Certification record ${record.plugin} is outside the approved scope.`);
        }
        if (seen.has(record.plugin)) {
            throw new Error(`Duplicate certification record ${record.plugin}.`);
        }
        seen.add(record.plugin);
        if (!(["pending_provider_setup", "configured", "certified", "blocked"] as string[]).includes(record.status)) {
            throw new Error(`Invalid certification status for ${record.plugin}.`);
        }
        if (record.status === "certified") validateCertifiedRecord(record);
    }
    if (seen.size !== included.size) {
        throw new Error("Every included plugin must have one certification record.");
    }
    return candidate;
}

function validateCertifiedRecord(record: PluginCertification) {
    if (!record.sandboxVerified || !record.productionVerified || !record.lastCompatibilityTestAt) {
        throw new Error(`Certified plugin ${record.plugin} is missing verification evidence.`);
    }
    if (record.integrationType !== "local_skills" && !record.officialDocsUrl) {
        throw new Error(`Certified integration ${record.plugin} is missing official documentation.`);
    }
    if (
        record.integrationType === "hosted_connector" &&
        record.providerApplicationStatus !== "approved"
    ) {
        throw new Error(`Certified connector ${record.plugin} lacks an approved provider application.`);
    }
}
