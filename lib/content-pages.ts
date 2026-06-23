import { assetPath } from "@/lib/assets";

export type ContentPage = {
    slug: string;
    type: "Blog" | "Research" | "Article";
    title: string;
    eyebrow: string;
    date: string;
    summary: string;
    image: string;
    video?: string;
    href: string;
    pdfHref?: string;
    sections: { heading: string; body: string[]; image?: { src: string; alt: string; caption?: string } }[];
};

export const contentPages: Record<string, ContentPage> = {
    "nap-security": {
        slug: "nap-security",
        type: "Blog",
        title: "Introducing Nap Security",
        eyebrow: "Release",
        date: "28th April, 2026",
        summary: "A friendly look at how Nap v0.0.28 helps you move faster without making production code harder to trust.",
        image: assetPath("/images/a1.svg"),
        video: assetPath("/videos/security.mp4"),
        href: "/blogs/nap-security",
        sections: [
            {
                heading: "Built for the codebase you actually have",
                body: [
                    "Most real projects are not neat demos. They have old decisions, hidden conventions, fragile auth flows, payment callbacks, environment variables, database tables, and a few files everyone is slightly afraid to touch. Nap v0.0.28 is built with that reality in mind.",
                    "The point of this release is not just to make an agent write more code. You already know that code is easy to generate. The harder part is getting useful changes that fit the repo, respect the risky areas, and leave you with a diff you can actually review.",
                    "That is why Nap leans into a simple rhythm: inspect first, explain the plan, make the smallest useful patch, run a check, and tell you what is still uncertain. If a task touches auth, billing, Supabase, or production setup, Nap should slow down and make those assumptions visible instead of pretending everything is equally safe.",
                    "You should feel like Nap is working beside you, not racing ahead of you. A good session should end with enough context that you can make the final call with confidence.",
                ],
            },
            {
                heading: "Security should feel practical, not dramatic",
                body: [
                    "Security in day-to-day coding is usually not a movie scene. It is a missing role check, a payment route that trusts the wrong value, a database policy that looks fine until a second organization joins, or an auth redirect that works locally but breaks in production.",
                    "Nap is designed to treat those areas with extra care. If you ask it to change a dashboard tab, it should not casually rewrite your auth flow. If you ask it to fix a payment button, it should think about the server verification path, not only the UI state.",
                    "This is also why review quality matters. When Nap reviews code, the useful answer is not a vague compliment. You want findings first, missing checks called out, and a plain explanation of what was verified and what was not.",
                    "The goal is controlled speed. Move quickly where the risk is low. Slow down where the blast radius is high. Keep every change small enough that a real person can say yes or no without reading the whole codebase again.",
                ],
            },
            {
                heading: "A CLI that stays close to your workflow",
                body: [
                    "Nap is terminal-first because the terminal is already where your project tells the truth. Git status, package scripts, build output, failing tests, local logs, and framework errors are all sitting there. Nap can use that evidence instead of guessing from a prompt alone.",
                    "You can ask direct, practical things: inspect this folder, explain this error, patch only this component, review this diff, run the build, or summarize what changed before I commit. Those requests are small, but they are exactly what everyday engineering work is made of.",
                    "The more specific you are, the better Nap gets. Say `do not change auth`, `only edit the pricing page`, `run npm run build`, or `explain the Supabase table assumption first`. Those constraints are not friction. They are how you keep the agent inside the lane you actually want.",
                    "That is the shape of Nap v0.0.28: a coding assistant that helps you move, but still respects your judgment, your repo, and your review process.",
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
        summary: "How visual context helps Nap understand what you mean when a page feels wrong, too wide, too loud, or not polished enough.",
        image: assetPath("/images/a2.webp"),
        href: "/blogs/advanced-graphic-memory",
        sections: [
            {
                heading: "Sometimes the screenshot says it better",
                body: [
                    "Frontend feedback is hard to explain with words alone. You might say a dashboard feels too AI-like, but the real issue could be the gradients, the border weight, the spacing, the icon scale, the typography, or the way the sidebar sits next to the content.",
                    "A screenshot gives Nap a more honest view of the problem. It can see relationships that are awkward to describe: a card is too tall, a heading is too loud, the image crop feels wrong, or the active state is pulling too much attention.",
                    "That does not mean Nap becomes the designer. You still set the direction. The visual memory simply helps the agent understand the page you are looking at, so it can make a smaller and more accurate code change.",
                    "In practice, that means fewer random redesigns and more careful fixes. If the problem is width, Nap should adjust width. If the problem is the right rail, it should not rebuild the whole docs page.",
                ],
            },
            {
                heading: "Use images as engineering evidence",
                body: [
                    "A screenshot is not decoration. It is evidence. It can show overflow, broken crop ratios, weak contrast, crowded cards, inconsistent rounded corners, or a mobile layout that looks fine in code but wrong on screen.",
                    "The best workflow is simple: show Nap the current screen, tell it what feels off, and give it a boundary. For example, you might say `make the image a clean 16:9 crop`, `remove the gradients`, `make the headers smaller`, or `keep the product color style the same`.",
                    "That combination works well because the image gives context and the boundary keeps the patch focused. Nap can inspect the component, change the relevant classes, and still leave you with a diff that makes sense.",
                    "This is especially helpful when you are matching a reference without copying it blindly. You can borrow the structure or mood of a product while keeping Nap's own brand, colors, content, and interaction style.",
                ],
            },
            {
                heading: "Better UI review loops",
                body: [
                    "A good UI review loop is not `make it better`. That is too vague. A better loop is: compare the current screen to the intended feeling, name the mismatch, patch the smallest thing, and check the result again.",
                    "Nap should reason about alignment, density, hierarchy, contrast, interaction states, and whether the page still feels like the same product after the change. That is how you avoid the generic AI look where every page suddenly gets huge gradients, oversized cards, and random glow effects.",
                    "When this works, you do not have to translate every design instinct into Tailwind by hand. You can speak naturally, Nap can inspect the code, and you can still review exactly what changed.",
                    "That is the useful version of visual memory: not magic, not a replacement for taste, but a way to make frontend iteration clearer and less exhausting.",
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
        summary: "A practical guide to splitting coding work across agent lanes without losing control of the repo.",
        image: assetPath("/images/blog-main.webp"),
        href: "/blogs/parallel-agents",
        sections: [
            {
                heading: "Parallel work only helps when ownership is clear",
                body: [
                    "Running multiple agents can feel powerful. One agent can inspect the API, another can build the UI, another can write tests, and another can review the diff. When the task is shaped well, that can save real time.",
                    "But parallel work can also become chaos very quickly. If two agents edit the same component, or if one agent changes the database assumption while another builds UI on the old assumption, you do not get speed. You get cleanup work.",
                    "The trick is ownership. Each agent needs a lane. One lane might investigate. One lane might implement. One lane might review. One lane might watch logs or run checks. If those lanes stay separate, the work becomes easier to understand.",
                    "Think of yourself as the coordinator. You are not trying to create a swarm for the sake of it. You are assigning clear responsibilities so the agents can help without stepping on each other.",
                ],
            },
            {
                heading: "A practical swarm pattern",
                body: [
                    "A simple pattern is explorer, worker, reviewer. The explorer reads the code and answers a focused question. The worker makes the bounded patch. The reviewer checks the result for bugs, regressions, missing verification, and unrelated changes.",
                    "For example, imagine a billing dashboard change. One lane can inspect the Supabase tables and explain the assumptions. Another lane can update the billing tab UI. A third lane can prepare a review checklist for payment verification. That is useful because each lane has a different job.",
                    "TMUX makes this easier to follow because each pane can hold a role, a command history, and a narrow context. You can keep one pane for Git status and build output, one for implementation, one for review notes, and one for logs or docs.",
                    "The final step still matters. Parallel work is not finished just because each agent says it is done. The combined diff has to build, make sense, and feel like one product change.",
                ],
                image: {
                    src: assetPath("/images/tmux-swarm.webp"),
                    alt: "TMUX panes coordinating explorer, worker, and reviewer agent lanes",
                    caption: "A TMUX-style swarm keeps investigation, implementation, review, and verification visible as separate lanes.",
                },
            },
            {
                heading: "When not to split the task",
                body: [
                    "Do not split a task just because it sounds exciting. Split it only when the lanes are obvious. If everyone needs to edit the same file, use one careful agent instead of three noisy ones.",
                    "Do not split the work when nobody understands the problem yet. If the auth flow is confusing, start with one investigation. Build a shared understanding first. Once the shape is clear, then decide whether implementation can be divided.",
                    "Some work needs one thread of judgment. Security architecture, payment flows, schema design, and product positioning often need careful sequencing more than raw throughput.",
                    "A good rule is this: split by ownership, not by ambition. If you cannot say what each lane owns, the swarm is probably not ready.",
                ],
            },
            {
                heading: "How Nap should bring it back together",
                body: [
                    "The merge step is where a swarm either becomes useful or messy. Nap should gather the changed files, explain which lane touched what, run the agreed check, and summarize the combined result as one coherent change.",
                    "If the diff shows overlap, slow down. Overlap is not just a Git problem. It usually means the task boundaries were unclear. The right move may be to collapse the work back into one lane or ask a reviewer to choose the cleaner approach.",
                    "A successful swarm ends with a plain handoff: what changed, why it changed, what was checked, and what still carries risk. The more parallel the work becomes, the more important that final handoff is.",
                ],
            },
        ],
    },
    findings: {
        slug: "findings",
        type: "Blog",
        title: "What Nap Found: Case Studies On OpenSource Codebases",
        eyebrow: "Findings",
        date: "25th May, 2026",
        summary: "How Nap is used to inspect payment flows, auth paths, open-source projects, and company-style codebases for risky bugs before they become production incidents.",
        image: assetPath("/images/case-study.svg"),
        href: "/blogs/findings",
        sections: [
            {
                heading: "Findings are more useful than vague promises",
                body: [
                    "A coding agent should not only say that it cares about security. It should be able to point at the kinds of mistakes it can actually help you catch. That is what this page is about: the practical findings Nap looks for when it reviews real code paths.",
                    "In our testing, Nap has been used against payment-style flows, dashboard auth, organization membership logic, billing state, webhook verification, token accounting, and open-source codebases where small mistakes can become expensive problems.",
                    "For company-facing work, including payment products and Dodo Payments-style integration paths, we avoid publishing sensitive exploit detail. The useful public lesson is the pattern: payment code needs server-side verification, idempotent callbacks, trusted provider records, and careful user-to-subscription mapping.",
                    "The goal is not to create drama around bugs. The goal is to make risky code easier to review before it ships.",
                ],
            },
            {
                heading: "Payment and billing bugs Nap looks for",
                body: [
                    "Payment systems are full of tiny trust boundaries. The frontend may know which plan a user selected, but it should not be the source of truth for whether money was captured. The server needs to verify provider signatures, order IDs, amount, currency, account ownership, and subscription state.",
                    "Nap reviews these areas by following the complete path: price button, login requirement, order creation, payment provider response, verification endpoint, database update, dashboard state, invoices, and token grants. If any step trusts a client value too much, that is a finding.",
                    "In Dodo Payments-like and Razorpay-like flows, the most common risks are mismatched currency handling, stale subscription state, duplicate webhook processing, payment success shown before verification, and records being attached to the wrong user or organization.",
                    "Those are not flashy bugs, but they matter. A single bad assumption can give someone the wrong plan, charge the wrong account, lose billing history, or make support impossible when a customer asks what happened.",
                ],
            },
            {
                heading: "Auth, roles, and organization access",
                body: [
                    "Many security issues come from role checks that look reasonable in isolation but fail across the whole product. A route may check that a user is logged in, but not whether they belong to the organization. A dashboard may hide a button while the API still accepts the request.",
                    "Nap is useful here because it can inspect both sides of the feature. It can compare the UI permission model with the server route, Supabase query, RLS policy, and membership table. If those layers disagree, that disagreement becomes a concrete finding.",
                    "For teams and organizations, Nap looks for owner/admin/member confusion, invitations that can be accepted by the wrong email, broad profile search results, duplicate members, missing billing role checks, and records that use the login profile when they should use the canonical profile.",
                    "This is where anti-slop matters. A feature can look finished while the actual access model is still fuzzy. Nap's job is to slow down at exactly that moment and make the assumption visible.",
                ],
            },
            {
                heading: "Testing on open-source projects",
                body: [
                    "We also test Nap on open-source software because public codebases are messy in a healthy way. They have history, conventions, incomplete docs, edge cases, and real maintainability pressure. That makes them better test material than toy repositories.",
                    "Projects such as X and OpenSandbox-style codebases are useful because they let us evaluate whether Nap can read unfamiliar structure, find risky files, follow framework conventions, and explain a bug without rewriting everything around it.",
                    "In open-source testing, the best findings are often small: an unchecked input, a missing null guard, a misleading error state, a brittle environment assumption, a route that should be protected, or a test gap around a high-risk branch.",
                    "The point is not to embarrass maintainers. The point is to see whether Nap can behave like a careful reviewer: precise, respectful, reproducible, and focused on making the code safer.",
                ],
            },
            {
                heading: "How we describe a finding",
                body: [
                    "A good finding should be useful to an engineer who has to fix it. Nap tries to describe what is wrong, where it appears, why it matters, what could happen, and what kind of patch would reduce the risk.",
                    "We prefer concrete language over scary language. Instead of saying `this is broken`, a better finding says `this route verifies login but not organization membership, so a logged-in user may be able to query records outside their workspace if they know an ID`.",
                    "That format keeps the work grounded. It gives the developer a file, a behavior, a risk, and a path to verification. If the finding cannot be reproduced or explained, it should not be inflated.",
                    "This is how Nap should help teams: not by pretending every issue is catastrophic, but by catching real weaknesses early enough that fixing them is still calm.",
                ],
            },
        ],
    },
    "security-risks": {
        slug: "security-risks",
        type: "Research",
        title: "Security: An Overview Of Scaling Codebases",
        eyebrow: "Research",
        date: "28th April, 2026",
        summary: "A readable research note on where coding agents can create security risk, and how to keep their work reviewable.",
        image: assetPath("/images/re1.webp"),
        href: "/research/security-risks",
        pdfHref: "/r1.pdf",
        sections: [
            {
                heading: "Why orchestration changes the risk model",
                body: [
                    "A coding agent is not just a text generator. It can inspect files, edit code, run terminal commands, read errors, and carry assumptions from one step into the next. That is useful, but it also changes the risk model.",
                    "If an agent treats every file as equally safe, it can move too quickly through areas that deserve caution. Auth callbacks, payment verification, organization roles, database policies, secrets, migrations, and dependency changes all have a bigger blast radius than ordinary UI copy.",
                    "The risk is not that agents are always reckless. The risk is that they can sound confident while missing one important boundary. A payment button may look fixed while the server verification path is still wrong. A dashboard may show the right state while the database policy is too open.",
                    "So the first rule is simple: before the agent edits risky code, it should explain what it believes is true. Who is logged in? Who owns the row? Which endpoint verifies the payment? Which policy denies access? Those questions make the work safer.",
                ],
            },
            {
                heading: "The mistakes are usually small",
                body: [
                    "Most security problems in agentic coding do not look dramatic. They look like small missing checks, broad queries, trusted client values, weak webhook handling, or a migration that assumes every user belongs to one organization.",
                    "Those mistakes are easy to miss because the diff can look clean. The UI works. The build passes. The copy is better. But the dangerous part may be in the server route, the database policy, or the way a user ID is trusted.",
                    "That is why narrow patches matter. When the diff is small, you can review it. When the agent rewrites too much, you spend your energy understanding the rewrite instead of checking the risk.",
                    "A good agent should protect your attention. It should avoid touching unrelated files, avoid inventing production secrets, and say exactly what it could not verify locally.",
                ],
            },
            {
                heading: "Use review boundaries before you need them",
                body: [
                    "You can make agentic work safer by giving boundaries early. Say `do not change auth`, `inspect only`, `do not edit migrations`, or `explain the RLS assumption before patching`. These instructions are not micromanagement. They are guardrails.",
                    "The agent should also name risky files on its own. If a task touches an API route, a payment handler, an auth callback, or an organization membership table, Nap should make that visible before editing.",
                    "This creates a healthier workflow. Low-risk changes can move quickly. High-risk changes get a plan, a small patch, and a clear verification path.",
                    "The best outcome is not maximum autonomy. It is controlled acceleration. You still make the final decision, but the agent does the heavy lifting in a way you can understand.",
                ],
            },
            {
                heading: "Terminal commands should be evidence",
                body: [
                    "Terminal access is powerful because it lets an agent run builds, tests, searches, and local checks. But commands should be treated as evidence, not theater.",
                    "A useful command answers a question. Did the app build? Did TypeScript pass? Did the failing test still fail? Did the migration command produce an error? The result should shape the final answer.",
                    "Destructive commands are different. Anything that resets work, rewrites history, applies schema changes, or touches deployment state should be explicit and controlled. A coding agent should not casually run risky commands just because it can.",
                    "When a command cannot be run, Nap should say so. A clear manual checklist is better than a fake sense of certainty.",
                ],
            },
            {
                heading: "What safer orchestration looks like",
                body: [
                    "A safer flow is easy to describe: inspect, plan, patch, verify, summarize. Inspect the relevant files. Explain the intended change. Make the smallest useful patch. Run the strongest local check. Then summarize what changed and what still needs human attention.",
                    "This approach does not make the agent slow. It makes the agent trustworthy. You can still move quickly, but now the work arrives in a form that a careful developer can review.",
                    "That is the direction Nap is built around: not blind automation, not fear of automation, but useful automation that stays legible. The agent should help you ship faster without making your codebase harder to reason about.",
                ],
            },
        ],
    },
    "memory-context": {
        slug: "memory-context",
        type: "Research",
        title: "Memory & Context For The New AI Agents",
        eyebrow: "Research",
        date: "12th February, 2026",
        summary: "A readable research note on how coding agents remember project intent, use context, and stay useful inside large real-world codebases.",
        image: assetPath("/images/re2.webp"),
        href: "/research/memory-context",
        pdfHref: "/r2.pdf",
        sections: [
            {
                heading: "Context is the new working memory",
                body: [
                    "The next generation of coding agents is not only about larger models. It is about how well the agent understands the codebase it is standing inside. A useful agent needs to remember the task, the files it inspected, the constraints you gave it, and the reasons behind the current patch.",
                    "Context is more than a big prompt. It includes repository structure, naming patterns, previous diffs, package scripts, framework conventions, auth assumptions, payment flows, environment variables, and the parts of the project that should not be touched.",
                    "When context is handled well, the agent stops behaving like a clever autocomplete box. It starts behaving like a teammate who can hold the shape of the project in its head long enough to make a small, reviewable change.",
                    "That is the core idea behind this note: memory and context decide whether AI coding feels useful, or whether it turns into scattered slop that looks confident but does not understand the system.",
                ],
            },
            {
                heading: "Memory should be selective, not noisy",
                body: [
                    "A coding agent does not need to remember everything equally. In fact, remembering too much can make the work worse. Old assumptions, irrelevant files, stale errors, and unrelated snippets can pull the agent away from the actual task.",
                    "Good memory is selective. It keeps the goal, the boundaries, the important files, and the verification path. It lets go of noise. If a task is about a dashboard layout, the agent should not carry payment migration details into the patch unless they are relevant.",
                    "This matters most in large codebases. Real projects have history. They have old experiments, duplicate components, unfinished migrations, and comments that may no longer be true. An agent should treat memory as evidence to weigh, not as a pile of text to obey blindly.",
                    "Nap is designed around that kind of careful memory: inspect the project, keep the useful context close, and make assumptions visible when the evidence is weak.",
                ],
            },
            {
                heading: "Repo understanding beats isolated snippets",
                body: [
                    "A code snippet can be correct and still be wrong for the repo. It might use the wrong styling pattern, skip the existing helper, duplicate a query, ignore a route convention, or bypass a security check that the rest of the app depends on.",
                    "That is why context-aware coding agents need to read before they write. They should search the project, compare nearby patterns, understand the current file boundaries, and explain why a specific edit belongs in a specific place.",
                    "For Nap, the ideal workflow is not to generate a large answer from memory alone. It is to use local evidence: `rg` results, file contents, build output, tests, framework errors, and Git diffs. The agent should use the repo as the source of truth.",
                    "This makes the output calmer. Fewer random abstractions. Fewer surprise redesigns. Fewer patches that solve the prompt while quietly breaking the product.",
                ],
            },
            {
                heading: "Context must survive the whole task",
                body: [
                    "The hardest part of agentic coding is not the first edit. It is keeping the task coherent across inspection, planning, patching, verification, and final summary. Context has to survive that whole loop.",
                    "If the user says `do not change desktop`, that constraint should still be alive after the agent opens five files. If the build fails because of an unrelated local edit, the agent should remember not to fix someone else's work. If the task touches auth or billing, the agent should keep risk visible until the end.",
                    "This is where memory becomes a safety feature. It prevents the agent from drifting. It helps the final answer explain what changed, what was checked, and what still needs manual confirmation.",
                    "A good coding agent does not just remember facts. It remembers responsibility.",
                ],
            },
            {
                heading: "Where Nap fits",
                body: [
                    "Nap treats memory and context as part of the engineering workflow, not decoration. It should inspect first, identify the relevant files, keep the user's boundaries alive, make small patches, and run the strongest practical check before summarizing.",
                    "The best version of this is collaborative. You bring intent, product taste, and final judgment. Nap brings repository awareness, terminal evidence, and a bias toward reviewable anti-slop changes.",
                    "That does not make coding fully autonomous, and it should not. It makes each step easier to understand: what changed, why it changed, what context it depended on, and how you can verify it before trusting it.",
                ],
            },
        ],
    },
    "agent-reliability": {
        slug: "agent-reliability",
        type: "Research",
        title: "Agent Reliability In Production Codebases",
        eyebrow: "Research",
        date: "18th May, 2026",
        summary: "A research note on making coding agents more predictable, reviewable, and useful when they work across real production repositories.",
        image: assetPath("/images/r3.webp"),
        href: "/research/agent-reliability",
        sections: [
            {
                heading: "Reliability starts before the first edit",
                body: [
                    "A coding agent feels reliable when it understands what kind of work it is doing before it starts changing files. A small copy fix, a dashboard layout change, a migration, and a payment verification bug should not all be treated with the same level of freedom.",
                    "In production codebases, reliability comes from a rhythm. The agent should inspect the repository, identify the relevant files, understand the risky boundaries, and then make the smallest useful change. That sounds simple, but it is where many sloppy agent sessions go wrong.",
                    "The real problem is usually not that an agent cannot write code. It is that it writes code before it has enough evidence. It guesses a helper name, invents a table relationship, ignores an existing style pattern, or changes a nearby file because it looks convenient.",
                    "Nap is built around the opposite habit. It should read first, patch second, and explain the path between the two in language a developer can actually review.",
                ],
            },
            {
                heading: "Predictable agents make smaller promises",
                body: [
                    "A reliable agent does not need to sound heroic. In fact, the best agents are often calm and narrow. They say what they checked, what they changed, what they could not verify, and what still needs a human decision.",
                    "That matters because production work is full of hidden context. A component may be reused in three places. A route may rely on middleware. A Supabase table may have an RLS policy that changes what a query can see. A payment flow may look fine in the browser while the server callback is still the source of truth.",
                    "When Nap works well, it keeps those conditions visible. It should avoid large rewrites unless the user asks for one, avoid changing unrelated files, and avoid presenting a build as proof of business correctness.",
                    "This makes the output more predictable. You know where the change came from, why it exists, and how to check it before shipping.",
                ],
            },
            {
                heading: "Verification is part of the product",
                body: [
                    "A coding agent without verification is just a confident patch generator. Useful reliability requires evidence: a build, a test, a typecheck, a local reproduction, a browser check, or at least a clear manual checklist.",
                    "Verification does not have to be heavy every time. A Tailwind spacing change may only need a visual check. A database migration may need a much stricter path. The important part is matching the check to the risk.",
                    "Nap should make that matching explicit. If it changes auth, billing, organization membership, tokens, usage limits, or API access, it should treat the work as sensitive and say exactly how the change was tested.",
                    "That is the difference between speed and slop. Speed still respects evidence. Slop only cares that something appears to work once.",
                ],
            },
        ],
    },
    "secure-review-loops": {
        slug: "secure-review-loops",
        type: "Research",
        title: "Secure Review Loops For AI Coding",
        eyebrow: "Research",
        date: "27th May, 2026",
        summary: "A research note on building review loops where AI-generated code stays readable, bounded, and safe enough for real engineering teams.",
        image: assetPath("/images/r4.webp"),
        href: "/research/secure-review-loops",
        sections: [
            {
                heading: "The review loop is where quality appears",
                body: [
                    "AI coding does not become production-ready at generation time. It becomes useful through the review loop: inspect the intent, read the diff, check the risky areas, run the right command, and decide whether the patch belongs in the codebase.",
                    "This is why Nap focuses on anti-slop behavior. A patch can be visually impressive and still be hard to trust. It may touch too many files, skip a security check, add a duplicate helper, or solve the visible page while ignoring the API underneath it.",
                    "A secure review loop keeps the work small enough to understand. It asks the agent to explain the assumption, make a narrow edit, and give the reviewer evidence instead of vibes.",
                    "That does not make the process slow. It makes the speed usable. You can move quickly because the shape of the change is legible.",
                ],
            },
            {
                heading: "Security review should be boring in a good way",
                body: [
                    "The best security review is often quiet. It catches the missing role check, the trusted client value, the broad database query, the weak payment state, or the redirect path that works locally but breaks in production.",
                    "These issues do not always look dramatic. They often sit inside ordinary feature work. That is exactly why an agent needs to know when to slow down and look across the whole path: UI, route, server handler, database policy, and final user state.",
                    "Nap should help by naming the risk early. If a change touches Supabase, Razorpay, OAuth, organizations, tokens, or usage limits, the review should not be treated like a simple styling patch.",
                    "The goal is not fear. The goal is fewer surprises after deploy.",
                ],
            },
            {
                heading: "Readable output compounds",
                body: [
                    "A readable agent patch saves time today and protects the codebase tomorrow. The next engineer can understand what changed without reverse-engineering a giant diff. The next agent can inspect the same area without carrying accidental noise forward.",
                    "This is especially important for teams. Once multiple people and multiple agents touch the same product, the review loop becomes shared infrastructure. Clear summaries, small commits, explicit tests, and stable naming all make future work easier.",
                    "Secure review loops are not only about catching bugs. They are about keeping the codebase understandable while AI increases the pace of change.",
                    "That is the version of AI coding Nap is trying to push toward: faster work, but with enough taste, restraint, and evidence that humans still feel in control.",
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
        summary: "A plain-English look at what Nap tries to measure when it evaluates coding agents.",
        image: assetPath("/images/evals.webp"),
        href: "/research/benchmarks",
        sections: [
            {
                heading: "Benchmarks should measure useful behavior",
                body: [
                    "A coding benchmark should not only ask whether an agent can produce code. That is too shallow. You also want to know whether the agent understood the repo, kept the patch small, avoided unrelated edits, and checked its work.",
                    "For Nap, a strong result means the agent can move through a realistic terminal workflow. It should inspect files, reason about the task, make a focused change, run a relevant command, and explain the result in a way a developer can trust.",
                    "That is why production behavior matters. In real projects, the hard part is not writing a function in isolation. The hard part is changing the right thing without breaking the surrounding system.",
                    "Good evals should reward that kind of care. They should make it obvious when an agent is fast but sloppy, or careful but too slow, or confident without enough evidence.",
                ],
            },
            {
                heading: "What we care about most",
                body: [
                    "Nap cares about reviewable output. If the diff is huge, unrelated, or hard to explain, it is not a great result even if the final answer looks impressive.",
                    "Nap also cares about verification. A local build, a lint run, a targeted test, or a clear manual checklist tells you more than a confident summary. If something was not checked, the agent should say so plainly.",
                    "The best benchmark behavior looks a lot like a good teammate: understand the task, make the smallest responsible change, call out risk, and leave the next person with less confusion than they started with.",
                ],
            },
        ],
    },
};
