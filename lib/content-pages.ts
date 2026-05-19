export type ContentPage = {
    slug: string;
    type: "Blog" | "Research" | "Article" | "Feature";
    title: string;
    eyebrow: string;
    date: string;
    summary: string;
    image: string;
    href: string;
    sections: { heading: string; body: string[] }[];
};

export const contentPages: Record<string, ContentPage> = {
    "nap-code-launch": {
        slug: "nap-code-launch",
        type: "Blog",
        title: "What is new in Nap v0.0.28",
        eyebrow: "Product update",
        date: "28th April, 2026",
        summary: "Nap v0.0.28 focuses on faster production workflows, safer review loops, and clearer CLI ergonomics for teams shipping real code.",
        image: "/images/a1.png",
        href: "/blog/nap-code-launch",
        sections: [
            {
                heading: "Built for production codebases",
                body: [
                    "This release tightens the workflow around repositories that already have real tests, deployment constraints, auth rules, and payment surfaces. Nap is most useful when it can inspect the surrounding project before making a change.",
                    "The goal is not to generate more code. The goal is to generate code that can survive review, match project conventions, and be verified with the same commands your team already trusts.",
                ],
            },
            {
                heading: "Faster review loops",
                body: [
                    "Nap now leans harder into inspect, plan, patch, and verify loops. That means a task should move from context gathering to focused edits and then into a build, test, or review pass before handoff.",
                    "This is especially important around security-sensitive areas like authentication, API handlers, billing, database access, and user-controlled input.",
                ],
            },
        ],
    },
    "advanced-graphic-memory": {
        slug: "advanced-graphic-memory",
        type: "Blog",
        title: "Advanced graphic memory and understanding for agents",
        eyebrow: "Visual agents",
        date: "12th February, 2026",
        summary: "A product note on how screenshots, interface state, and visual context help coding agents make better frontend decisions.",
        image: "/images/a2.png",
        href: "/blog/advanced-graphic-memory",
        sections: [
            {
                heading: "Why visual memory matters",
                body: [
                    "Frontend work is often about small details: spacing, hierarchy, contrast, rhythm, and whether a screen feels intentional. Text-only instructions can miss those details.",
                    "Nap uses visual context as a way to ground implementation choices. A screenshot can clarify the target faster than a long written description of margins and alignment.",
                ],
            },
            {
                heading: "Better UI review",
                body: [
                    "Visual references also help review. Nap can compare the current implementation against a target, call out mismatches, and focus edits on the parts that matter instead of rewriting an entire page.",
                ],
            },
        ],
    },
    "production-coding-agents": {
        slug: "production-coding-agents",
        type: "Blog",
        title: "Production coding agents and security review",
        eyebrow: "Security",
        date: "28th April, 2026",
        summary: "How Nap approaches production codebases, review quality, and safer AI-assisted development.",
        image: "/images/a1.png",
        href: "/blog/production-coding-agents",
        sections: [
            {
                heading: "Security is a workflow",
                body: [
                    "A coding agent should not treat every file the same. Auth, payments, secrets, migrations, and permissions deserve slower, more deliberate work.",
                    "Nap is designed to identify those areas, explain why they matter, and keep changes small enough for a human to review confidently.",
                ],
            },
            {
                heading: "Anti-slop engineering",
                body: [
                    "Anti-slop code is readable, scoped, and connected to project behavior. It avoids broad rewrites, ornamental abstractions, and unverified changes.",
                ],
            },
        ],
    },
    "parallel-agents": {
        slug: "parallel-agents",
        type: "Article",
        title: "Parallel agents and subagents as swarms in TMUX",
        eyebrow: "Docs article",
        date: "2nd May, 2026",
        summary: "A practical article on splitting coding work into clear agent lanes without losing control of the repository.",
        image: "/images/docs.png",
        href: "/articles/parallel-agents",
        sections: [
            {
                heading: "Use parallelism carefully",
                body: [
                    "Parallel agents are useful when a task has genuinely separate workstreams. One lane can inspect API logic, another can update UI, and another can run verification or review.",
                    "The key is ownership. Each agent should know which files or responsibility area it owns, and it should avoid reverting or overwriting work from another lane.",
                ],
            },
            {
                heading: "When not to split",
                body: [
                    "Do not split tightly coupled edits across agents. If every change touches the same files, one careful session is usually safer than several parallel ones.",
                ],
            },
        ],
    },
    "orchestration-systems": {
        slug: "orchestration-systems",
        type: "Research",
        title: "Orchestration systems designed for harness and optimisation",
        eyebrow: "Research",
        date: "2nd May, 2026",
        summary: "Research notes on coordinating agent workflows across tasks, terminals, tools, and review boundaries.",
        image: "/images/r1.png",
        href: "/research/orchestration-systems",
        sections: [
            {
                heading: "Harnessing multiple workflows",
                body: [
                    "Agent orchestration is about turning raw model capability into reliable engineering throughput. The harness decides what context is available, what tools can run, and what verification is required.",
                    "For Nap, orchestration matters because production work is rarely a single prompt. It is a sequence of inspection, planning, patching, review, and verification.",
                ],
            },
            {
                heading: "Optimisation without losing safety",
                body: [
                    "Speed is useful only when the result remains reviewable. Nap favours smaller patches, clear handoffs, and explicit checks over giant unverified rewrites.",
                ],
            },
        ],
    },
    "research-graphic-memory": {
        slug: "research-graphic-memory",
        type: "Research",
        title: "Advanced graphic memory and understanding for agents",
        eyebrow: "Research",
        date: "12th February, 2026",
        summary: "Research direction for visual memory, interface understanding, and screenshot-based agent feedback loops.",
        image: "/images/r2.png",
        href: "/research/advanced-graphic-memory",
        sections: [
            {
                heading: "From screenshots to decisions",
                body: [
                    "Visual memory helps agents connect interface state to implementation choices. A screenshot can reveal spacing, hierarchy, overflow, contrast, and interaction details that are hard to capture in text.",
                    "This research direction is especially useful for dashboard work, landing pages, docs pages, and any UI where polish depends on small visual relationships.",
                ],
            },
        ],
    },
    benchmarks: {
        slug: "benchmarks",
        type: "Research",
        title: "Nap remains State-Of-The-Art on the industry benchmarks",
        eyebrow: "Evals",
        date: "2nd May, 2026",
        summary: "A benchmark overview for terminal coding, SWE-style tasks, and production-oriented agent evaluation.",
        image: "/images/evals.png",
        href: "/research/benchmarks",
        sections: [
            {
                heading: "Benchmarking production behavior",
                body: [
                    "Benchmarks should measure more than whether an agent can write code. They should reward understanding, minimal patches, verification, and the ability to avoid unsafe changes.",
                    "Nap is evaluated around terminal workflows, repository context, code review quality, and the practical constraints that appear in production projects.",
                ],
            },
        ],
    },
    "security-focused-code": {
        slug: "security-focused-code",
        type: "Feature",
        title: "Security focused code",
        eyebrow: "Feature",
        date: "2nd May, 2026",
        summary: "Why Nap puts security review, permission boundaries, and risky surfaces at the center of its coding workflow.",
        image: "/images/f1-cursor.png",
        href: "/features/security-focused-code",
        sections: [
            {
                heading: "Security before speed",
                body: [
                    "Nap is designed to slow down around high-risk code. Authentication, payments, secrets, migrations, and permission checks should be inspected before they are changed.",
                    "This does not make the workflow slower overall. It prevents the expensive kind of speed: fast changes that later need emergency review or rollback.",
                ],
            },
        ],
    },
    "anti-slop-efficient-code": {
        slug: "anti-slop-efficient-code",
        type: "Feature",
        title: "Anti slop and efficient code",
        eyebrow: "Feature",
        date: "2nd May, 2026",
        summary: "How Nap keeps generated changes scoped, maintainable, and easy to review.",
        image: "/images/f1-cursor.png",
        href: "/features/anti-slop-efficient-code",
        sections: [
            {
                heading: "Small patches win",
                body: [
                    "Anti-slop engineering means avoiding broad, decorative, or unverified changes. Nap should make the smallest useful patch, explain it, and run the relevant check.",
                    "Efficient code is not just fewer lines. It is code that fits the project, respects existing abstractions, and can be maintained by the next developer.",
                ],
            },
        ],
    },
};
