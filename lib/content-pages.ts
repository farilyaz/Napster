import { assetPath } from "@/lib/assets";
export type ContentPage = {
    slug: string;
    type: "Blog" | "Research" | "Article";
    title: string;
    eyebrow: string;
    date: string;
    summary: string;
    image: string;
    href: string;
    sections: { heading: string; body: string[] }[];
};

export const contentPages: Record<string, ContentPage> = {
    "nap-security": {
        slug: "nap-security",
        type: "Blog",
        title: "Introducing Nap Security",
        eyebrow: "Release",
        date: "28th April, 2026",
        summary: "Nap v0.0.28 focuses on faster production workflows, safer review loops, and clearer CLI ergonomics for teams shipping real code.",
        image: assetPath("/images/a1.png"),
        href: "/blogs/nap-security",
        sections: [
            {
                heading: "A release for real repositories",
                body: [
                    "Nap v0.0.28 is built around the kind of work that happens after a product is already alive. Real repositories have messy history, local conventions, fragile auth flows, payment callbacks, dashboard state, environment variables, and deployment assumptions. This release is less about showing that an agent can write code and more about making sure it can work inside that reality without creating chaos.",
                    "The biggest product shift is toward a tighter inspect, plan, patch, and verify loop. Nap should understand what is already in the project before changing files. It should identify the risky areas, explain the intended patch, keep the diff small, and run the command that proves the result is still safe. That workflow sounds simple, but it is the difference between useful AI assistance and a pile of code that nobody wants to review.",
                    "The CLI experience has also been tuned for repeated daily use. Short tasks should feel fast. Larger tasks should feel deliberate. When a request touches auth, billing, Supabase, or production configuration, Nap should slow down and make the tradeoffs visible instead of pretending every file carries the same risk.",
                ],
            },
            {
                heading: "Faster review loops without rushing the dangerous parts",
                body: [
                    "Speed matters, but only when it preserves reviewability. In v0.0.28, Nap leans harder into small patches and clear handoffs. A good Nap session should end with changed files, verification commands, and residual risks. If something could not be tested locally, Nap should say that plainly so the next human step is obvious.",
                    "This matters most in the parts of the stack where a small mistake is expensive: authentication, API handlers, payment verification, database access, organization roles, and user-controlled input. Nap is designed to treat these as high-friction areas. The point is not to block progress. The point is to make the dangerous work visible enough that you can move quickly with confidence.",
                    "The release also improves the shape of review prompts. Asking Nap to review a diff should produce findings first, not a generic compliment. The output should focus on behavior, regressions, missing tests, and security assumptions. When there are no findings, the agent should say so and name the checks it did not run.",
                ],
            },
            {
                heading: "Clearer CLI ergonomics",
                body: [
                    "The best CLI tools disappear into muscle memory. Nap is moving in that direction by making common workflows easier to express: inspect this folder, explain this error, patch this component only, review this diff, run this command, summarize what changed. The interface is intentionally terminal-first because the terminal already sits near Git, package scripts, framework commands, and local logs.",
                    "That does not mean the user should become passive. Nap works best when the developer names constraints. For example: do not change auth, only edit the pricing page, run npm run build, show table assumptions before touching Supabase. These constraints make the output better because they convert a vague request into a bounded engineering task.",
                    "v0.0.28 is a step toward a coding assistant that feels less like a novelty and more like a teammate who knows when to move fast, when to pause, and when to hand work back in a form that can actually be reviewed.",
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
        image: assetPath("/images/a2.png"),
        href: "/blogs/advanced-graphic-memory",
        sections: [
            {
                heading: "Why visual memory matters",
                body: [
                    "Frontend implementation is full of details that are difficult to describe in text. A user can say that a dashboard feels too AI-like, but the real issue might be gradients, rounded corners, excessive tooltip copy, line weight, spacing rhythm, or a mismatch between the sidebar and the rest of the product. A screenshot compresses those observations into a form the agent can reason about directly.",
                    "Graphic memory gives an agent continuity across visual tasks. Instead of treating each prompt as a disconnected CSS request, Nap can remember that the product is using a black background, compact typography, rounded-xl surfaces, restrained borders, and a professional dashboard aesthetic. That context helps the next patch fit the product instead of feeling randomly generated.",
                    "The goal is not to make the agent a designer. The goal is to make implementation feedback sharper. Visual context lets Nap connect a complaint like `this is too wide` or `the grid looks bad` to concrete layout changes such as max-width, column sizing, padding, overflow, and text hierarchy.",
                ],
            },
            {
                heading: "Screenshots as engineering input",
                body: [
                    "Screenshots are especially useful when the implementation target is a known interface. A dashboard inspired by Cursor, a docs page inspired by OpenAI, or a pricing table with a specific toggle behavior all involve spatial relationships. Text can describe those relationships, but images reveal them instantly.",
                    "A good visual workflow still needs boundaries. Tell Nap what to match exactly and what to adapt. For example, you might ask for a fixed left dashboard sidebar, GitHub-style usage squares, and no gradients, while still keeping Nap's own logo, colors, and content. That produces a page inspired by a reference without cloning it blindly.",
                    "Visual review also helps prevent overcorrection. If only the right-hand docs rail is too loud, the agent should not redesign the whole docs page. It should adjust the active text, add a thin progress rail, and preserve the rest of the layout. Images help isolate that kind of change.",
                ],
            },
            {
                heading: "Better UI review loops",
                body: [
                    "A strong UI review loop has three steps: compare the current screen to the intended behavior, name the mismatches, and patch the smallest set of styles or components. Nap should avoid generic visual filler. It should reason about alignment, density, hierarchy, interaction states, and whether the page still feels like the same product after the change.",
                    "This is why visual memory belongs next to code review. A frontend bug is not always a broken function. Sometimes the bug is a page that technically works but feels untrustworthy because spacing is off, cards are inconsistent, or active states are too heavy. Nap should be able to recognize those issues and turn them into precise implementation tasks.",
                    "The long-term direction is an agent that can move between screenshot, component tree, CSS classes, and build output without losing the design intent. That is how visual context becomes engineering leverage rather than decoration.",
                ],
            },
        ],
    },
    
    "parallel-agents": {
        slug: "parallel-agents",
        type: "Article",
        title: "Parallel agents and subagents as swarms in TMUX",
        eyebrow: "Article",
        date: "2nd May, 2026",
        summary: "A practical article on splitting coding work into clear agent lanes without losing control of the repository.",
        image: assetPath("/images/docs.png"),
        href: "/blogs/parallel-agents",
        sections: [
            {
                heading: "Parallelism only helps when ownership is clear",
                body: [
                    "Parallel agents are tempting because software work often feels blocked by time. One agent could inspect the API, another could build the UI, another could write tests, and another could review the diff. In the right task, that structure works beautifully. In the wrong task, it creates merge conflicts, duplicated reasoning, and patches that fight each other.",
                    "The difference is ownership. Each agent needs a lane that can be completed without stepping on the others. A UI worker can own a dashboard component. An API worker can own a route handler. A review worker can inspect the diff without editing files. If two agents need the same file, the task is probably too coupled to split safely.",
                    "TMUX-style workflows make this visible because each lane can have its own terminal, context, and command history. The human operator becomes the coordinator: assigning scopes, watching for overlap, and integrating the final result into one coherent diff.",
                ],
            },
            {
                heading: "A practical swarm pattern",
                body: [
                    "A useful pattern is explorer, worker, reviewer. The explorer reads the codebase and answers a specific question. The worker makes a bounded patch. The reviewer checks the result for bugs, regressions, and missing verification. These roles can run in parallel when they do not block each other.",
                    "For example, imagine a dashboard billing change. One lane can inspect Supabase table assumptions. Another can update the billing tab UI using only existing props. A third can prepare a review checklist for payment verification. The key is that only one lane owns the files that will actually change, or each lane owns a clearly separate file set.",
                    "The final integration step should be done carefully. Parallel work is not complete just because each lane says it is done. The combined diff still needs to build, behave consistently, and make sense as one product change.",
                ],
            },
            {
                heading: "When not to split",
                body: [
                    "Do not split a task when the problem is conceptual rather than mechanical. If nobody understands the auth flow, launching three editing agents will not help. Start with one investigation. Build a shared understanding. Then decide whether implementation can be divided.",
                    "Do not split tasks that all edit the same component, migration, or API route. The merge cost will erase the speed benefit. One careful session is better than multiple agents rewriting the same logic with different assumptions.",
                    "Parallelism is a power tool. Nap should use it when the structure is obvious and avoid it when the work needs a single thread of judgment. The goal is not more agents. The goal is more controlled progress.",
                ],
            },
        ],
    },

    "orchestration-systems": {
        slug: "orchestration-systems",
        type: "Research",
        title: "Security Risks and Code Vulnerability In AI Agentic Orchestration Coding",
        eyebrow: "Research",
        date: "28th April, 2026",
        summary: "A research note on the security risks that appear when coding agents coordinate file edits, terminal commands, repository context, and automated review loops.",
        image: assetPath("/images/r1.png"),
        href: "/research/orchestration-systems",
        sections: [
            {
                heading: "Why orchestration changes the risk model",
                body: [
                    "Agentic coding systems do more than generate snippets. They inspect repositories, reason over multiple files, run commands, modify configuration, and sometimes connect to payment, authentication, or database infrastructure. That orchestration is powerful, but it also expands the surface area where mistakes can become security problems.",
                    "The central risk is misplaced authority. If an agent treats every file and every command as equally safe, it may make broad changes in areas where a human reviewer would normally slow down. Auth callbacks, API routes, migrations, environment handling, role checks, billing verification, and dependency updates all need a higher-friction review path.",
                ],
            },
            {
                heading: "Common vulnerability patterns",
                body: [
                    "The most common failures come from incomplete context. An agent might fix a UI path while missing a server-side permission check, add a payment flow without verifying webhook signatures, or adjust database records without understanding row-level security policies. These issues rarely look dramatic in a diff, which is why they are easy to miss.",
                    "Another pattern is over-broad editing. When a coding agent rewrites more than the task requires, it can introduce regressions outside the reviewed area. Small, bounded patches are easier to reason about and easier to verify. In security-sensitive workflows, reviewability is a safety feature.",
                ],
            },
            {
                heading: "Safer orchestration practices",
                body: [
                    "A safer coding agent should inspect before editing, name risky files, keep patches narrow, and run verification commands when possible. It should also clearly report what it could not test. For example, if Razorpay keys, Supabase policies, or production-only callbacks are unavailable locally, the final summary should say so instead of pretending the flow was fully verified.",
                    "Nap is designed around that discipline: terminal-first work, explicit constraints, small patches, and security-aware review. The goal is not to stop automation. The goal is to make automation legible enough that developers can ship faster without losing control of the codebase.",
                ],
            },
        ],
    },

    "research-graphic-memory": {
        slug: "research-graphic-memory",
        type: "Research",
        title: "Making Machine, Embedded & IoT Coding more efficient in AI Orchestration for Coding",
        eyebrow: "Research",
        date: "12th February, 2026",
        summary: "Research direction for improving machine, embedded, and IoT coding workflows with AI orchestration, tighter feedback loops, and safer automation.",
        image: assetPath("/images/r2.png"),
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
        image: assetPath("/images/evals.png"),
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
};
