import LegalPage from "@/components/legalPage";
import { pageMetadata } from "@/lib/seo";
import type { Metadata } from "next";

export const metadata: Metadata = pageMetadata({
    title: "Data Usage",
    description: "How Nap Code may process product, code, usage, token, organization, billing, and diagnostic data.",
    path: "/data-usage",
});

const sections = [
    {
        title: "Product data",
        body: [
            "Nap uses account, authentication, organization, plan, billing, usage, token, command, and diagnostic data to operate the website, dashboard, CLI workflows, subscriptions, and team features.",
            "CLI usage may include actions, timestamps, token counts, model activity, security review counts, repository-level context, and command metadata needed to provide useful coding assistance and accurate usage reporting.",
            "Organization usage may connect individual member activity to an organization record so owners and admins can understand seats, spending, billing periods, usage limits, and subscription status.",
        ],
    },
    {
        title: "Code and prompt processing",
        body: [
            "When you ask Nap to inspect, explain, edit, or review code, relevant prompts, files, diffs, command outputs, and context may be processed to complete the requested task.",
            "You should avoid sending secrets, private keys, credentials, production tokens, or unrelated sensitive personal data through prompts or project files unless the product feature specifically requires it and you are authorized to share it.",
            "Nap may use logs and diagnostics to debug failures, improve reliability, detect abuse, and support users. We aim to keep this processing limited to what is needed for the product to work well.",
        ],
    },
    {
        title: "Billing and payment data",
        body: [
            "Nap tracks subscription and payment-related data such as plan slug, interval, billing date, amount, currency, provider, payment status, invoice status, and verification records.",
            "Payment card or bank details are handled by payment providers and are not intended to be stored directly by Nap. Nap stores the records needed to verify payment status and connect a subscription to the correct user or organization.",
            "For questions about data usage, billing records, or organization usage visibility, contact support@nap-code.com.",
        ],
    },
];

export default function DataUsagePage() {
    return (
        <LegalPage
            title="Data Usage"
            description="This page explains what product, code, usage, and billing data Nap may process to provide CLI workflows, dashboards, organization features, and subscriptions."
            sections={sections}
        />
    );
}
