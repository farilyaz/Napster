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
    "nap-code-launch": {
        slug: "nap-code-launch",
        type: "Blog",
        title: "What is new in Nap v0.0.28",
        eyebrow: "Product update",
        date: "28th April, 2026",
        summary: "Nap v0.0.28 focuses on faster production workflows, safer review loops, and clearer CLI ergonomics for teams shipping real code.",
        image: assetPath("/images/a1.png"),
        href: "/blogs/nap-code-launch",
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
    "production-coding-agents": {
        slug: "production-coding-agents",
        type: "Blog",
        title: "Production coding agents and security review",
        eyebrow: "Security",
        date: "28th April, 2026",
        summary: "How Nap approaches production codebases, review quality, and safer AI-assisted development.",
        image: assetPath("/images/a1.png"),
        href: "/blogs/production-coding-agents",
        sections: [
            {
                heading: "Security is a workflow, not a badge",
                body: [
                    "A coding agent cannot become production-ready simply by claiming to care about security. Security has to show up in the workflow. It has to affect what the agent inspects, when it asks for a plan, how small the patch is, what commands it runs, and what it says in the final handoff.",
                    "Nap treats authentication, payments, secrets, database policies, migrations, and organization permissions as high-risk surfaces. These areas deserve slower movement and clearer explanations. When the task touches them, the agent should identify the files involved, explain the assumptions, and avoid broad edits unless there is a deliberate reason.",
                    "This approach is practical. Most production bugs are not cinematic security failures. They are small mistakes in authorization checks, callback verification, role membership, input handling, or stale assumptions about database rows. A useful coding agent should help catch those small mistakes before they become expensive.",
                ],
            },
            {
                heading: "Anti-slop engineering",
                body: [
                    "Anti-slop code is scoped, readable, and connected to behavior. It does not introduce ornamental abstractions just to look sophisticated. It does not rewrite a page when a conditional is wrong. It does not use fake data where the product needs Supabase records. It does not hide uncertainty behind confident summaries.",
                    "Nap's ideal patch is boring in the best way: it changes the files that need changing, preserves surrounding behavior, runs a relevant check, and explains the result. Boring patches are easier to review. They are easier to revert. They are easier for another engineer to maintain two weeks later.",
                    "This is why review quality matters as much as generation quality. A coding agent should be able to look at its own diff and ask: did I touch unrelated files, did I add fragile state, did I skip a check, did I make payment code less clear, did I accidentally change UI copy? That second pass is where a lot of AI-generated slop gets removed.",
                ],
            },
            {
                heading: "Human review remains part of the system",
                body: [
                    "Nap is not meant to remove human judgment from production work. It is meant to make human judgment easier to apply. A good agent surfaces context, narrows the patch, and leaves a trail of reasoning. The developer still decides whether the change is acceptable.",
                    "For teams, that means agent output should fit normal review culture. It should create diffs that can become pull requests, summaries that can become commit messages, and checklists that can become QA steps. The agent is part of the engineering system, not a separate magical lane outside it.",
                    "The best version of AI-assisted development is not unlimited autonomy. It is controlled acceleration: move quickly where the risk is low, slow down where the blast radius is high, and keep every change understandable enough that a teammate can say yes with confidence.",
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
    "security-focused-code": {
        slug: "security-focused-code",
        type: "Article",
        title: "Security focused code",
        eyebrow: "Guide",
        date: "2nd May, 2026",
        summary: "Why Nap puts security review, permission boundaries, and risky surfaces at the center of its coding workflow.",
        image: assetPath("/images/docs.png"),
        href: "/blogs/security-focused-code",
        sections: [
            {
                heading: "Security before speed",
                body: [
                    "Security-focused coding starts with the assumption that not every file carries the same risk. A copy change in a FAQ is not the same as a payment verification route. A style tweak in the navbar is not the same as a Supabase migration. Nap should know when a task needs extra caution.",
                    "That caution should be visible. Before editing a risky surface, Nap should inspect the flow and explain what it believes is true. Who is authenticated? Which user owns this resource? Which table stores the subscription? Which server verifies the payment? Which role can invite members? These questions prevent many subtle bugs.",
                    "Moving slowly at the beginning often makes the whole task faster. It avoids the expensive loop where a quick patch creates a security assumption that later has to be untangled under pressure.",
                ],
            },
            {
                heading: "Boundaries make agents safer",
                body: [
                    "A good security workflow gives the agent boundaries. It might be allowed to inspect the entire API folder, but only edit one route. It might be allowed to suggest a migration, but not apply it. It might be allowed to review payment code, but must ask before changing database records.",
                    "These boundaries are not about mistrusting the tool. They are about matching autonomy to risk. Low-risk tasks can move quickly. High-risk tasks should have explicit plans, small diffs, and clear verification.",
                    "In practice, this means prompts should include constraints such as `do not change auth`, `do not alter schema`, `explain RLS assumptions first`, or `only patch the missing admin check`. Constraints are how the developer keeps control of the system.",
                ],
            },
            {
                heading: "Reviewable security changes",
                body: [
                    "Security changes should be reviewable by another human. The diff should be small enough to understand. The summary should explain the risk and the fix. The verification should include commands when possible and manual checks when external services are involved.",
                    "For example, a payment patch may require a local build plus a manual Razorpay test. An OTP patch may require a real email flow. A Supabase policy change may require checking both allowed and denied access paths. Nap should name those checks instead of hiding behind a vague success message.",
                    "That is the practical meaning of security-focused code: fewer magical changes, more explicit assumptions, and a final result that a careful engineer can trust.",
                ],
            },
        ],
    },
    "anti-slop-efficient-code": {
        slug: "anti-slop-efficient-code",
        type: "Article",
        title: "Anti slop and efficient code",
        eyebrow: "Guide",
        date: "2nd May, 2026",
        summary: "How Nap keeps generated changes scoped, maintainable, and easy to review.",
        image: assetPath("/images/docs.png"),
        href: "/blogs/anti-slop-efficient-code",
        sections: [
            {
                heading: "Small patches win",
                body: [
                    "Anti-slop engineering begins with restraint. The best patch is often the smallest patch that solves the real problem. If the pricing toggle needs a smoother animation, the answer is not a full pricing page redesign. If the docs rail needs a better active state, the answer is not a new documentation system.",
                    "Small patches have compounding advantages. They are easier to review, easier to test, easier to explain, and easier to revert. They also protect product taste because the agent is less likely to introduce random visual language or unrelated abstractions.",
                    "Nap should therefore ask what the task actually requires. Does this need a component extraction? Does this need a schema change? Does this need new state? Or can the fix be a focused class adjustment, a safer query, or one clearer conditional?",
                ],
            },
            {
                heading: "Efficiency is not just fewer lines",
                body: [
                    "Efficient code is code that fits the project. Sometimes that means fewer lines. Sometimes it means a little more explicit code because the behavior is important and should be obvious. Generated code often becomes slop when it optimizes for looking clever instead of being maintainable.",
                    "Nap should prefer the patterns already present in the repository unless there is a clear reason to change them. If the site uses Tailwind classes inline, a patch should not introduce a new styling framework. If the dashboard reads from Supabase directly in one place, a patch should either follow that pattern or explain why it needs a helper.",
                    "The point is continuity. Good agent output should feel like it belongs to the codebase, not like a foreign object dropped into it.",
                ],
            },
            {
                heading: "How to ask for anti-slop work",
                body: [
                    "The prompt matters. Ask Nap to avoid fake data, preserve copy, keep spacing consistent, use existing components, and run the build. Ask it to show the diff and call out anything it did not verify. These instructions create a narrow lane for useful work.",
                    "Anti-slop review can also happen after the fact. Ask Nap to inspect a diff for unnecessary complexity, duplicated logic, untested assumptions, and unrelated changes. The result should be a set of concrete findings, not a vague request to make things cleaner.",
                    "The best AI-assisted codebases will not be the ones with the most generated code. They will be the ones where generated work is consistently shaped, reviewed, and reduced until it feels intentional.",
                ],
            },
        ],
    },
    "orchestration-systems": {
        slug: "orchestration-systems",
        type: "Research",
        title: "Security Risks and Code Vulnerability In AI Agentic Orchestration Coding",
        eyebrow: "Research",
        date: "2nd May, 2026",
        summary: "Research notes on the security risks, code vulnerability patterns, and review boundaries that appear when AI agents orchestrate coding workflows.",
        image: assetPath("/images/r1.png"),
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
