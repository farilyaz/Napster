export type SiteSearchItem = {
    title: string;
    type: "Article" | "Research" | "Blog";
    href: string;
    description: string;
    keywords: string[];
};

export const siteSearchItems: SiteSearchItem[] = [
    {
        title: "Nap CLI overview",
        type: "Article",
        href: "/docs#overview",
        description: "What Nap CLI is, how it works inside a local repository, and when to use it.",
        keywords: ["docs", "overview", "cli", "agent", "terminal", "coding"],
    },
    {
        title: "Quickstart",
        type: "Article",
        href: "/docs#quickstart",
        description: "Install Nap, open a project, sign in, and run the first useful task.",
        keywords: ["quickstart", "install", "npm", "login", "first task"],
    },
    {
        title: "Install Nap CLI",
        type: "Article",
        href: "/docs#install",
        description: "Install and upgrade Nap CLI with npm.",
        keywords: ["install", "npm i", "nap-cli", "upgrade"],
    },
    {
        title: "Prompting Nap",
        type: "Article",
        href: "/docs#prompting",
        description: "Write clear prompts with context, goals, constraints, and verification steps.",
        keywords: ["prompt", "prompting", "instructions", "verification"],
    },
    {
        title: "Commands and slash commands",
        type: "Article",
        href: "/docs#commands",
        description: "Use direct CLI commands and interactive slash commands for controlled workflows.",
        keywords: ["commands", "slash", "status", "permissions", "model"],
    },
    {
        title: "Image inputs",
        type: "Article",
        href: "/docs#images",
        description: "Use screenshots, diagrams, and mockups when visual context matters.",
        keywords: ["images", "screenshots", "ui", "design", "visual"],
    },
    {
        title: "Local code review",
        type: "Article",
        href: "/docs#review",
        description: "Review diffs for security issues, regressions, missing tests, and anti-slop cleanup.",
        keywords: ["review", "diff", "security", "regression", "tests"],
    },
    {
        title: "Subagents",
        type: "Article",
        href: "/docs#subagents",
        description: "Split broad work into scoped agent lanes with separate ownership.",
        keywords: ["subagents", "parallel", "agents", "team"],
    },
    {
        title: "Sandbox and approvals",
        type: "Article",
        href: "/docs#sandbox",
        description: "Control what Nap can read, write, and run before it asks for approval.",
        keywords: ["sandbox", "approval", "permissions", "security"],
    },
    {
        title: "Security workflows",
        type: "Article",
        href: "/docs#security",
        description: "Audit auth, payments, APIs, database policies, secrets, and permission checks.",
        keywords: ["security", "auth", "payments", "api", "secrets", "rls"],
    },
    {
        title: "Nap remains State-Of-The-Art on industry benchmarks",
        type: "Research",
        href: "/research/benchmarks",
        description: "Research notes on Nap benchmark performance and agent evaluation.",
        keywords: ["research", "benchmarks", "state of the art", "evals", "agents"],
    },
    {
        title: "Advanced graphic memory and understanding for agents",
        type: "Research",
        href: "/research/advanced-graphic-memory",
        description: "Research direction for visual memory, UI context, and agent understanding.",
        keywords: ["research", "graphic memory", "visual", "agents", "understanding"],
    },

    {
        title: "What is new in Nap v0.0.28",
        type: "Blog",
        href: "/blog/nap-code-launch",
        description: "A product update on faster production workflows, safer review loops, and clearer CLI ergonomics.",
        keywords: ["blog", "launch", "update", "v0.0.28", "product"],
    },
    {
        title: "Orchestration systems designed for harness and optimisation",
        type: "Research",
        href: "/research/orchestration-systems",
        description: "Research notes on coordinating agent workflows across tools, terminals, and review boundaries.",
        keywords: ["research", "orchestration", "harness", "optimisation", "agents"],
    },
    {
        title: "Production coding agents and security review",
        type: "Blog",
        href: "/blog/production-coding-agents",
        description: "How Nap approaches production codebases, review quality, and safer AI-assisted development.",
        keywords: ["blog", "production", "security", "coding agents", "review"],
    },
    {
        title: "Parallel agents and subagents as swarms in TMUX",
        type: "Blog",
        href: "/articles/parallel-agents",
        description: "How multiple scoped agent lanes can help teams move faster without losing control.",
        keywords: ["blog", "parallel", "subagents", "tmux", "swarms"],
    },
    {
        title: "Advanced graphic memory and understanding for agents",
        type: "Blog",
        href: "/blog/advanced-graphic-memory",
        description: "A product note on visual context, screenshots, and agent memory for frontend work.",
        keywords: ["blog", "graphic memory", "images", "frontend", "visual"],
    },
];
