import { docsNavigation, docsPages } from "@/lib/docs-pages";

export type SiteSearchItem = {
    title: string;
    type: "Article" | "Research" | "Blog";
    href: string;
    description: string;
    keywords: string[];
};

const docsSearchItems: SiteSearchItem[] = docsNavigation.flatMap((group) =>
    group.items.map((item) => {
        const page = docsPages[item.id];
        const sectionKeywords = page.sections.flatMap((section) => [
            section.title,
            ...section.body,
        ]);

        return {
            title: page.title,
            type: "Article",
            href: `/docs/${page.id}`,
            description: page.summary,
            keywords: [group.title, item.label, page.title, page.summary, ...sectionKeywords],
        };
    })
);

export const siteSearchItems: SiteSearchItem[] = [
    ...docsSearchItems,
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
