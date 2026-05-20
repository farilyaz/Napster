import { assetPath } from "@/lib/assets";
export type DocsMedia = {
    src: string;
    alt: string;
    caption: string;
};

export type DocsSection = {
    id: string;
    title: string;
    body: string[];
    code?: string;
    bullets?: string[];
    image?: DocsMedia;
};

export type DocsPage = {
    id: string;
    label: string;
    group: string;
    title: string;
    summary: string;
    sections: DocsSection[];
};

export const docsNavigation = [
    {
        title: "Start",
        items: [
            { label: "Overview", id: "overview" },
            { label: "Quickstart", id: "quickstart" },
            { label: "Install", id: "install" },
            { label: "First task", id: "first-task" },
        ],
    },
    {
        title: "CLI Workflows",
        items: [
            { label: "Interactive mode", id: "interactive" },
            { label: "Prompting", id: "prompting" },
            { label: "Commands", id: "commands" },
            { label: "Fix bugs", id: "fix-bugs" },
            { label: "Code review", id: "review" },
            { label: "Refactor safely", id: "refactor" },
        ],
    },
    {
        title: "Team Work",
        items: [
            { label: "Git workflow", id: "git" },
            { label: "Rules", id: "rules" },
            { label: "Organizations", id: "organizations" },
            { label: "Usage and billing", id: "usage-billing" },
        ],
    },
    {
        title: "Operate",
        items: [
            { label: "Security", id: "security" },
            { label: "Troubleshooting", id: "troubleshooting" },
        ],
    },
];

const page = (input: DocsPage) => input;

export const docsPages: Record<string, DocsPage> = {
    overview: page({
        id: "overview",
        label: "Overview",
        group: "Start",
        title: "Nap CLI overview",
        summary: "Learn how Nap works as a security-focused coding CLI for real repositories, not toy snippets.",
        sections: [
            {
                id: "what-nap-is",
                title: "What Nap is",
                body: [
                    "Nap is a coding CLI that works from your terminal and helps you understand, edit, test, and review a real codebase. It is built for practical engineering work: reading files, following project structure, making focused patches, and checking the result with the commands your repository already uses.",
                    "The product direction is security-first and anti-slop. That means Nap should not produce huge unreviewable rewrites when a small patch will do. It should inspect before editing, explain risky areas, keep changes close to the request, and help you verify the final result before you ship it.",
                    "Think of Nap as a careful pair programmer who can move through a repository quickly but still respects the normal engineering loop: understand the problem, make the smallest useful change, run the check, and leave a clean summary for review.",
                ],
                code: "cd my-app\nnap \"explain the auth flow, find risky files, and suggest the smallest safe improvement\"",
                image: {
                    src: assetPath("/images/docs.png"),
                    alt: "Nap documentation and CLI workflow preview",
                    caption: "Use the docs as a working handbook: open a project, describe the task, let Nap inspect, then review the patch.",
                },
            },
            {
                id: "how-it-works",
                title: "How the CLI loop works",
                body: [
                    "A good Nap session has a visible loop. First, Nap reads the files and command output that matter. Next, it forms a short plan. Then it edits the smallest set of files needed. Finally, it runs a check and explains what changed so you can review the diff.",
                    "This loop is useful because it turns vague requests into concrete engineering steps. Instead of asking for a broad redesign, you can ask Nap to inspect a route, identify the likely bug, patch only the broken behavior, and run the exact command that proves the page still builds.",
                ],
                bullets: [
                    "Inspect: read code, package scripts, routes, API handlers, tests, and Git state.",
                    "Plan: name the risky files and the smallest patch before editing.",
                    "Patch: modify only the files needed for the current task.",
                    "Verify: run builds, tests, linting, or a manual checklist.",
                ],
                code: "nap \"inspect app/pricing and app/api/razorpay, then explain the payment flow before editing\"",
            },
            {
                id: "when-to-use",
                title: "When to use Nap",
                body: [
                    "Use Nap when the work needs codebase context. It is strongest when it can read multiple files, understand relationships between components and APIs, and run local commands after changing code. It is especially useful for bug fixes, security review, dashboard work, docs, migrations, and turning product requests into small implementation steps.",
                    "For high-risk work, ask Nap to slow down. Anything involving authentication, subscriptions, payment callbacks, tokens, secrets, database policies, or admin permissions should start with inspection and a plan. That keeps the work understandable instead of magical.",
                ],
                code: "nap \"review the dashboard usage tab for fake data. Replace it with Supabase data only if you can verify the table shape.\"",
            },
        ],
    }),
    quickstart: page({
        id: "quickstart",
        label: "Quickstart",
        group: "Start",
        title: "Quickstart",
        summary: "Install Nap, open a repository, run your first useful prompt, and review the result.",
        sections: [
            {
                id: "install-and-open",
                title: "Install and open a project",
                body: [
                    "Install Nap globally so the command works from any repository. Then move into the root of the project you want Nap to understand. The repository root matters because it usually contains package scripts, framework config, source folders, database migrations, and Git history.",
                    "Once you run Nap from the project root, ask for a small first task. A narrow first task helps Nap learn the shape of the project without making unnecessary edits.",
                ],
                code: "npm i -g nap-cli\ncd ~/code/my-next-app\nnap",
            },
            {
                id: "first-command",
                title: "Run a first command",
                body: [
                    "A good first command asks Nap to inspect before editing. You can use this pattern for almost any codebase: explain the area, identify risk, suggest a small patch, then run a check. If the plan looks wrong, stop there and refine the prompt.",
                    "When you are new to a repository, ask for an explanation first. When you already know the bug, ask for a targeted patch and tell Nap exactly which command should pass afterwards.",
                ],
                code: "nap \"inspect the login page and explain how email OTP works. Do not edit yet.\"\nnap \"fix the broken OTP submit state and run npm run build\"",
                image: {
                    src: assetPath("/images/a1.png"),
                    alt: "Nap product interface preview",
                    caption: "Start with one concrete task. Nap works best when the goal, files, and verification command are visible.",
                },
            },
            {
                id: "review-the-output",
                title: "Review the output",
                body: [
                    "After Nap edits files, review the diff like you would review a teammate's pull request. The summary is helpful, but the diff is the source of truth. Look for accidental copy changes, broad refactors, missing tests, or anything that touches auth and billing unexpectedly.",
                    "If the patch is too large, ask Nap to reduce it. A smaller patch is usually easier to verify, easier to revert, and safer to ship.",
                ],
                code: "git status --short\ngit diff\nnap \"review this diff for regressions and missing verification\"",
            },
        ],
    }),
    install: page({
        id: "install",
        label: "Install",
        group: "Start",
        title: "Install Nap CLI",
        summary: "Set up the Nap command, verify it works, and keep the CLI updated.",
        sections: [
            {
                id: "global-install",
                title: "Global install",
                body: [
                    "The simplest setup is a global npm install. This makes the `nap` command available from any project folder. If you use multiple Node versions, install Nap in the Node version you normally use for development.",
                    "After installation, open a fresh terminal. Some shells only pick up global npm binaries after a new terminal session starts.",
                ],
                code: "npm i -g nap-cli\nnap --help",
            },
            {
                id: "verify-path",
                title: "Verify your PATH",
                body: [
                    "If your terminal says `nap: command not found`, the package may be installed but the npm global binary folder is not on your PATH. Check where npm stores global binaries, then confirm that directory is available in your shell.",
                    "This is a normal terminal setup issue rather than a Nap project issue. Once the shell can find the executable, you can run Nap from any repository.",
                ],
                code: "npm bin -g\nnpm list -g nap-cli\nwhich nap\nnap --version",
            },
            {
                id: "upgrade-cli",
                title: "Upgrade the CLI",
                body: [
                    "Upgrade Nap when you want the newest CLI fixes and workflow improvements. If your team needs everyone on the same version, write the chosen version into your project rules or onboarding notes.",
                    "When a CLI update changes behavior, run a small task first before using it on risky areas like migrations, auth, or payment code.",
                ],
                code: "npm i -g nap-cli@latest\nnap --version",
            },
        ],
    }),
    "first-task": page({
        id: "first-task",
        label: "First task",
        group: "Start",
        title: "Run your first task",
        summary: "Give Nap a task that is scoped, reviewable, and connected to a real verification command.",
        sections: [
            {
                id: "shape",
                title: "Shape the task",
                body: [
                    "A strong Nap task has four parts: context, goal, boundaries, and verification. Context tells Nap where to look. Goal tells it what outcome you want. Boundaries tell it what not to touch. Verification tells it how you will know the work is done.",
                    "This is the difference between vague AI output and production-friendly work. If you provide boundaries, Nap is less likely to wander into unrelated files or redesign things you did not ask it to change.",
                ],
                bullets: [
                    "Context: the route, component, API handler, command output, or error message.",
                    "Goal: the specific behavior you want after the patch.",
                    "Boundaries: files, features, copy, or styling that should not change.",
                    "Verification: build, test, lint, or a manual checklist.",
                ],
                code: "nap \"in app/dashboard, fix the members table loading state. Do not change Supabase schema. Run npm run build.\"",
            },
            {
                id: "inspect-first",
                title: "Ask for inspection first",
                body: [
                    "Inspection is useful when you are not sure where the bug lives. Ask Nap to explain the relevant files before it edits anything. That gives you a chance to correct the path if it is looking in the wrong place.",
                    "For risky flows, inspection should be the default. Login, subscriptions, organization membership, billing, usage tracking, and database writes should never be changed blindly.",
                ],
                code: "nap \"inspect the Razorpay payment flow. List the files involved and the likely verification path. Do not edit yet.\"",
            },
            {
                id: "finish-cleanly",
                title: "Finish cleanly",
                body: [
                    "A complete task ends with a summary you can trust: files changed, behavior changed, checks run, and anything not verified. If Nap cannot run a command because credentials or services are missing, ask it for a manual test checklist.",
                    "This habit is small but powerful. It lets you move quickly without losing the basic engineering discipline that keeps production systems stable.",
                ],
                code: "nap \"summarize changed files, commands run, and any remaining risk before I commit\"",
            },
        ],
    }),
    interactive: page({
        id: "interactive",
        label: "Interactive mode",
        group: "CLI Workflows",
        title: "Interactive mode",
        summary: "Use Nap as a focused terminal session for inspect, plan, edit, verify, and review.",
        sections: [
            {
                id: "session-flow",
                title: "Session flow",
                body: [
                    "Interactive mode is best when the task needs back-and-forth. Start the session, give Nap the goal, let it inspect the code, and ask for a plan before edits if the change is risky. Then let it patch and run the relevant checks.",
                    "Keep one goal active at a time. If you mix a login bug, a pricing redesign, and a docs rewrite in one session, the final diff becomes harder to review. Finish one clean patch, then move to the next task.",
                ],
                code: "nap\n> inspect the pricing page and payment API\n> explain the safest fix for failed verification\n> implement the fix\n> run npm run build\n> summarize files changed",
                image: {
                    src: assetPath("/images/evals.png"),
                    alt: "Nap CLI evaluation workflow preview",
                    caption: "Interactive work should still be structured. Ask Nap to move through inspection, patching, and verification visibly.",
                },
            },
            {
                id: "steer-session",
                title: "Steer the session",
                body: [
                    "If Nap starts moving too broadly, interrupt the direction with a constraint. You can ask it to restate the current goal, stop editing, narrow the file list, or produce a smaller patch. This is normal collaboration, not a failure.",
                    "Use plain language. Nap does not need a special ritual to understand that the patch is too large or that a file should not be touched.",
                ],
                code: "> stop editing and restate the current task\n> only touch app/pricing/page.tsx\n> make the smallest possible patch\n> do not change copy or database code",
            },
            {
                id: "handoff",
                title: "Handoff",
                body: [
                    "The handoff should read like a good pull request description. It should say what changed, why it changed, what commands ran, and what still needs human review. This is especially important when the patch touches user accounts, payments, usage tracking, or team permissions.",
                    "Ask Nap to be honest about what it could not verify. A clean unknown is better than pretending a check passed when it did not run.",
                ],
                code: "> give me a PR-style summary with files changed, tests run, and residual risks",
            },
        ],
    }),
    prompting: page({
        id: "prompting",
        label: "Prompting",
        group: "CLI Workflows",
        title: "Prompting Nap",
        summary: "Write prompts that produce smaller, safer, more useful code changes.",
        sections: [
            {
                id: "prompt-template",
                title: "Use a prompt template",
                body: [
                    "The easiest way to get better output is to use the same prompt shape repeatedly. Tell Nap the context, the goal, the boundaries, and the verification command. This turns an open-ended instruction into an engineering task.",
                    "The template is not meant to make prompts robotic. It simply gives Nap enough information to avoid guessing. The more specific you are about what should not change, the safer the patch will be.",
                ],
                code: "nap \"Context: app/login handles email OTP. Goal: show six OTP boxes after a valid email. Boundary: do not change Google login. Verify: run npm run build.\"",
            },
            {
                id: "examples",
                title: "Good prompt examples",
                body: [
                    "Good prompts are narrow and testable. They do not ask Nap to improve everything. They ask for one outcome and a check. If you need a broad result, split it into several small prompts that can each be reviewed.",
                    "Use these examples as starting points and replace the route, files, and commands with your project details.",
                ],
                code: "nap \"fix the navbar search overlay width. Only edit components/navbar.tsx. Run npm run build.\"\nnap \"review app/api for auth bypasses. Findings first, no edits.\"\nnap \"add Supabase reads to dashboard usage. Do not use fake data. Show me the table assumptions first.\"",
            },
            {
                id: "bad-prompts",
                title: "Avoid vague prompts",
                body: [
                    "Vague prompts create vague diffs. A prompt like `make this better` forces Nap to invent goals, which can lead to unwanted redesigns, copy changes, or broad refactors. Replace vague requests with concrete behavior.",
                    "If you do not know the exact fix, ask for investigation instead of implementation. `Find why this fails` is much safer than `fix everything`.",
                ],
                bullets: [
                    "Weak: make the dashboard better.",
                    "Better: inspect the dashboard overview tab and list the three biggest layout issues before editing.",
                    "Weak: fix auth.",
                    "Better: reproduce the OTP redirect issue, identify the callback file, and do not edit until you explain the flow.",
                ],
            },
        ],
    }),
    commands: page({
        id: "commands",
        label: "Commands",
        group: "CLI Workflows",
        title: "Commands",
        summary: "Run Nap directly from the terminal for focused implementation, review, and explanation tasks.",
        sections: [
            {
                id: "direct-prompts",
                title: "Direct prompts",
                body: [
                    "Direct prompts are useful when the task is small enough to describe in one command. You can ask Nap to explain a folder, fix a bug, review a diff, or run a build after a patch.",
                    "Keep the command short but complete. Include the file area and the check you expect Nap to run. If you do not want edits, say read-only.",
                ],
                code: "nap \"read-only: explain how app/api/teams/create works and list security assumptions\"\nnap \"fix the FAQ spacing and run npm run build\"",
            },
            {
                id: "review-commands",
                title: "Review commands",
                body: [
                    "Nap can help review your local diff before you commit. This is especially useful after fast UI work, generated migrations, payment changes, or refactors where a second pass catches mistakes.",
                    "Ask for findings first. That keeps the review focused on actual risk instead of a generic summary.",
                ],
                code: "git diff\nnap \"review this diff. Findings first. Focus on regressions, auth, payments, and missing tests.\"",
            },
            {
                id: "command-output",
                title: "Use command output",
                body: [
                    "When a build or test fails, paste the output or ask Nap to run the command. Error output gives Nap a concrete starting point. Without it, the agent has to guess which file or dependency is broken.",
                    "For flaky or environment-specific failures, ask Nap to explain what it can verify locally and what needs manual confirmation.",
                ],
                code: "npm run build\nnap \"explain this build error, identify the likely file, then patch only that file\"",
            },
        ],
    }),
    "fix-bugs": page({
        id: "fix-bugs",
        label: "Fix bugs",
        group: "CLI Workflows",
        title: "Fix bugs with Nap",
        summary: "Use Nap to reproduce, localize, patch, and verify bugs without turning them into broad rewrites.",
        sections: [
            {
                id: "reproduce",
                title: "Start with reproduction",
                body: [
                    "A bug fix should start with the symptom. Tell Nap what you clicked, what you expected, what happened instead, and any command or browser error you saw. If there is a stack trace, include it. If there is a broken UI state, describe it precisely.",
                    "Nap can inspect the code faster when it knows the exact failure. A bug report like `payment fails after checkout` is useful, but `verify-payment returns 403 after Razorpay success for logged-in users` is much better.",
                ],
                code: "nap \"payment verification fails after Razorpay success. Inspect app/api/razorpay/verify-payment and explain likely causes before editing.\"",
            },
            {
                id: "localize",
                title: "Localize the problem",
                body: [
                    "Before editing, ask Nap to name the likely files and why they matter. This keeps the patch focused. If the bug crosses frontend, API, and database code, Nap should explain the boundary between those layers before changing anything.",
                    "For data bugs, ask Nap to identify table assumptions. For UI bugs, ask it to identify state, props, and rendering conditions. For build bugs, ask it to identify the exact TypeScript or import failure.",
                ],
                code: "nap \"localize this dashboard usage bug. Identify frontend state, Supabase queries, and missing table fields. Do not edit yet.\"",
            },
            {
                id: "patch-and-check",
                title: "Patch and check",
                body: [
                    "Once the cause is clear, ask for the smallest patch and an explicit check. Small patches are easier to review and less likely to break nearby behavior. Nap should not rewrite the whole component if a single condition or query is wrong.",
                    "After the patch, run the relevant command. For a Next.js app, that may be `npm run build`. For a package with tests, run the targeted test first and the full suite only when it makes sense.",
                ],
                code: "nap \"apply the smallest fix for the dashboard usage bug. Then run npm run build and summarize the diff.\"",
            },
        ],
    }),
    review: page({
        id: "review",
        label: "Code review",
        group: "CLI Workflows",
        title: "Code review",
        summary: "Use Nap as a local reviewer for security, regressions, missing tests, and anti-slop cleanup.",
        sections: [
            {
                id: "findings-first",
                title: "Ask for findings first",
                body: [
                    "A useful review starts with problems, not praise. Ask Nap to list concrete findings with file references, impact, and suggested fixes. If there are no findings, it should say that and mention remaining risks or checks that were not run.",
                    "This style is especially useful before pushing to main. It catches accidental changes, broken edge cases, unsafe assumptions, and code that looks good visually but is brittle underneath.",
                ],
                code: "git diff\nnap \"review this diff. Findings first. Prioritize security, regressions, missing tests, and unexpected behavior.\"",
            },
            {
                id: "security-review",
                title: "Security review",
                body: [
                    "Security review should focus on specific surfaces: authentication, authorization, payment verification, database policies, secrets, user-controlled input, file uploads, and admin-only actions. Ask Nap to reason about abuse paths, not just code style.",
                    "For each issue, ask for risk, impact, reproduction path, and the smallest safe fix. This keeps the review actionable and avoids vague warnings.",
                ],
                code: "nap \"review app/api for auth bypasses, unsafe input handling, secret exposure, and payment verification mistakes. No edits.\"",
            },
            {
                id: "cleanup-review",
                title: "Anti-slop cleanup",
                body: [
                    "Anti-slop review is about maintainability. Ask Nap to find duplicated logic, dead text, fake data, unverified assumptions, messy state, and overcomplicated styling. The goal is not to make code fancy; the goal is to make it easier to trust.",
                    "When Nap finds cleanup work, ask for small follow-up patches. A cleanup diff should be even easier to review than a feature diff.",
                ],
                code: "nap \"review the dashboard for fake data, duplicate UI blocks, and unclear state names. Suggest small cleanup patches only.\"",
            },
        ],
    }),
    refactor: page({
        id: "refactor",
        label: "Refactor safely",
        group: "CLI Workflows",
        title: "Refactor safely",
        summary: "Use Nap for small, verifiable refactors that preserve behavior.",
        sections: [
            {
                id: "define-behavior",
                title: "Define behavior first",
                body: [
                    "A refactor should preserve behavior unless you explicitly ask for a behavior change. Tell Nap what must stay the same: routes, props, copy, API response shape, billing logic, auth behavior, or visual layout.",
                    "If the current behavior is unclear, start with a read-only explanation. Refactoring code you do not understand is risky, even with an AI assistant.",
                ],
                code: "nap \"read-only: explain components/navbar.tsx state and search behavior before any refactor\"",
            },
            {
                id: "split-work",
                title: "Split the work",
                body: [
                    "Large refactors should be split by responsibility. Extract a small helper, move a data map, simplify one component, or remove one duplicated block. Each step should build independently.",
                    "This keeps review sane. If a refactor changes twenty files and breaks the build, it is much harder to know which part caused the problem.",
                ],
                code: "nap \"extract the pricing plan card into a component. Do not change styles or payment behavior. Run npm run build.\"",
            },
            {
                id: "verify-refactor",
                title: "Verify the refactor",
                body: [
                    "After a refactor, run the same checks you would run after a feature change. Builds catch TypeScript and import problems. Tests catch behavior changes. Manual checks catch layout and interaction regressions.",
                    "Ask Nap to compare before and after behavior in the summary. If it cannot prove behavior stayed the same, that should be called out.",
                ],
                code: "npm run build\nnap \"summarize why this refactor should preserve behavior and list what still needs manual UI checking\"",
            },
        ],
    }),
    git: page({
        id: "git",
        label: "Git workflow",
        group: "Team Work",
        title: "Git workflow",
        summary: "Use Nap alongside normal Git habits so every change stays reviewable.",
        sections: [
            {
                id: "status-first",
                title: "Check status first",
                body: [
                    "Before Nap edits files, check the working tree. If there are unrelated local changes, tell Nap not to touch them. This matters when teammates or previous sessions have already modified files.",
                    "A clean Git habit prevents accidental reversions. Nap should work with the current state of the repo, not wipe out changes it did not make.",
                ],
                code: "git status --short\nnap \"make the docs change only. Do not stage or revert unrelated files.\"",
            },
            {
                id: "diff-review",
                title: "Review the diff",
                body: [
                    "After Nap edits files, inspect the diff. You can ask Nap to summarize the diff, but you should still look at the actual changed lines. This is how you catch unexpected copy changes, deleted files, or accidental broad rewrites.",
                    "For high-risk work, ask Nap for a review pass before the commit. The review should focus on behavior and risk, not just formatting.",
                ],
                code: "git diff\nnap \"summarize this diff and point out risky changes before I commit\"",
            },
            {
                id: "commit-cleanly",
                title: "Commit cleanly",
                body: [
                    "Commit only the files that belong to the task. If your working tree has unrelated changes, stage paths explicitly. This keeps the Git history understandable and makes it easier to revert one task without affecting another.",
                    "Ask Nap to produce a concise commit message only after the diff is final and the verification command has passed.",
                ],
                code: "git add app/docs components/docsShell.tsx lib/docs-pages.ts\ngit commit -m \"Improve Nap CLI docs\"",
            },
        ],
    }),
    rules: page({
        id: "rules",
        label: "Rules",
        group: "Team Work",
        title: "Project rules",
        summary: "Write practical rules that help Nap follow your team's engineering standards.",
        sections: [
            {
                id: "write-rules",
                title: "Write concrete rules",
                body: [
                    "Rules should be specific enough for Nap to follow. Avoid vague instructions like `make code clean`. Prefer rules that name commands, sensitive areas, style expectations, and review requirements.",
                    "Good rules reduce repeated prompting. If every task should run `npm run build`, write that down. If payment routes require a plan before editing, write that down too.",
                ],
                code: "# Nap project rules\n- Run npm run build before handoff.\n- Do not edit payment verification without explaining the flow first.\n- Do not use fake dashboard data; read from Supabase or show an empty state.",
            },
            {
                id: "security-rules",
                title: "Security rules",
                body: [
                    "Security rules should name the parts of the repo that deserve extra care. For many products, that includes auth callbacks, payment webhooks, Supabase policies, organization membership, API routes, and environment variables.",
                    "Tell Nap when to stop and ask for confirmation. You do not need slow approvals for every copy edit, but you do want deliberate behavior around destructive commands and sensitive data.",
                ],
                code: "nap \"before editing app/api or supabase migrations, explain the security assumptions and wait for confirmation\"",
            },
            {
                id: "design-rules",
                title: "Design rules",
                body: [
                    "Rules can also protect design consistency. If your product uses black backgrounds, rounded-xl cards, compact headers, and specific spacing, write those details into the project instructions. Nap will make fewer generic UI choices.",
                    "The more stable your visual language is, the less time you spend asking Nap to undo random gradients, excessive borders, or inconsistent rounding.",
                ],
                code: "# UI rules\n- Use black page backgrounds and #0b0b0b cards.\n- Prefer rounded-xl, not rounded-3xl.\n- Keep dashboard headers text-xl or text-2xl.\n- Do not add gradients unless requested.",
            },
        ],
    }),
    organizations: page({
        id: "organizations",
        label: "Organizations",
        group: "Team Work",
        title: "Organizations and teams",
        summary: "Use Nap with team accounts, organization membership, shared usage, and admin workflows.",
        sections: [
            {
                id: "team-model",
                title: "Team model",
                body: [
                    "For teams, Nap should separate individual accounts from organization accounts. An individual signs in, then belongs to one or more organizations. The organization owns seats, billing, shared rules, member roles, and team-level usage.",
                    "This model keeps personal usage and company usage understandable. It also makes billing and permissions easier to reason about because the organization can have owners and admins without giving every member billing control.",
                ],
                bullets: [
                    "Owner: manages organization settings and billing.",
                    "Admin: manages members, roles, and shared rules.",
                    "Billing: manages plan, seats, invoices, and payments.",
                    "Member: uses Nap under the organization workspace.",
                ],
                code: "nap \"inspect the organization tables and explain how members, roles, and individual profiles connect\"",
            },
            {
                id: "inviting-members",
                title: "Inviting members",
                body: [
                    "When a team grows, the product should make membership explicit. Invite members by email, assign a role, and connect their usage back to both their individual profile and the organization. This makes dashboard analytics and billing honest.",
                    "If you ask Nap to build member management, tell it whether invites should be email-only, immediate inserts, or a full invite-token flow. That decision affects database shape, security, and user experience.",
                ],
                code: "nap \"add an invite member flow for organizations. Explain the Supabase tables and RLS assumptions before editing.\"",
            },
            {
                id: "shared-rules",
                title: "Shared rules and commands",
                body: [
                    "Teams can use shared rules to keep Nap behavior consistent across repositories. Rules can define required checks, sensitive folders, preferred UI patterns, and security expectations. Shared commands can help everyone run the same review or release workflow.",
                    "This is where Nap becomes more than a solo CLI. The organization can standardize how engineers ask for reviews, how they handle payment code, and how they verify generated patches.",
                ],
                code: "nap \"create a team rule set for auth, payments, dashboard UI, and build verification. Keep it short and specific.\"",
            },
        ],
    }),
    "usage-billing": page({
        id: "usage-billing",
        label: "Usage and billing",
        group: "Team Work",
        title: "Usage and billing",
        summary: "Track actions, tokens, billing periods, seats, and payments clearly for individuals and organizations.",
        sections: [
            {
                id: "what-to-track",
                title: "What to track",
                body: [
                    "AI CLI billing needs clear usage records. Track the user, organization when applicable, model or action type, token counts, cost estimate, timestamp, and the workflow that created the usage. Without this data, dashboards become decorative instead of useful.",
                    "The dashboard should show real Supabase data, not fake usage. If no usage exists, show an empty state. That builds trust because users can see that the product is not inventing activity.",
                ],
                bullets: [
                    "Daily usage for charts and GitHub-style activity squares.",
                    "Token and action totals for current billing period.",
                    "Payment records from Razorpay verification.",
                    "Invoices and billing periods linked to account or organization.",
                ],
                code: "nap \"inspect dashboard usage queries. Remove fake data and show Supabase-backed empty states where records are missing.\"",
            },
            {
                id: "payment-flow",
                title: "Payment flow",
                body: [
                    "A safe payment flow starts by requiring login before checkout. The website creates a Razorpay order, stores a pending payment record, verifies the Razorpay signature after payment, then updates subscription and billing period records in Supabase.",
                    "Ask Nap to treat payment code as high-risk. Payment verification should not trust client-only values. The server should connect the payment to the authenticated user or organization and record the billing cycle, amount, currency, plan, and verification status.",
                ],
                code: "nap \"audit Razorpay create-order and verify-payment. Confirm payments link to Supabase users, plans, and billing periods.\"",
            },
            {
                id: "dashboard-display",
                title: "Dashboard display",
                body: [
                    "The dashboard should make billing understandable at a glance: current plan, remaining usage, next billing date, recent payments, invoices, and daily activity. For organizations, it should also show seats and member usage.",
                    "When data is not available, show the reason. For example: no subscription yet, no usage this period, no invoices created, or Supabase not configured. Avoid placeholder numbers because they make billing pages feel untrustworthy.",
                ],
                code: "nap \"build the billing tab from Supabase records only. If data is missing, show an empty state explaining what table is empty.\"",
                image: {
                    src: assetPath("/images/docs.png"),
                    alt: "Dashboard-style analytics preview",
                    caption: "Usage and billing pages should show real activity, empty states, and clear ownership of account data.",
                },
            },
        ],
    }),
    security: page({
        id: "security",
        label: "Security",
        group: "Operate",
        title: "Security workflows",
        summary: "Use Nap to inspect sensitive code carefully and produce actionable, reviewable security changes.",
        sections: [
            {
                id: "sensitive-surfaces",
                title: "Sensitive surfaces",
                body: [
                    "Security work starts by naming the sensitive surfaces. For a modern SaaS app, that usually includes login, OAuth callbacks, OTP verification, API routes, Supabase service-role usage, RLS policies, organization membership, Razorpay verification, file uploads, and environment variables.",
                    "Ask Nap to inspect these areas before editing. A security patch should explain what can go wrong, how likely it is, and what the smallest fix is.",
                ],
                code: "nap \"audit auth, payment, and organization APIs. No edits. Return findings with risk, impact, and file references.\"",
            },
            {
                id: "safe-changes",
                title: "Make safe changes",
                body: [
                    "When a finding is real, patch the smallest surface that fixes the issue. Avoid broad rewrites in security code unless the current design is fundamentally broken. Small changes are easier to reason about and easier to test.",
                    "For Supabase work, ask Nap to explain RLS assumptions. For payment work, ask it to explain server-side verification. For auth work, ask it to explain session state and redirect behavior.",
                ],
                code: "nap \"fix only the missing organization admin check. Do not change database schema. Run npm run build.\"",
            },
            {
                id: "security-handoff",
                title: "Security handoff",
                body: [
                    "A security handoff should include what was reviewed, what was fixed, what was not fixed, and how to verify the behavior manually. If the work depends on external credentials or live webhooks, Nap should say what could not be tested locally.",
                    "This is the right place to ask for a checklist. A good manual checklist is often more valuable than a vague claim that everything is secure.",
                ],
                code: "nap \"write a manual verification checklist for OTP login, Google login, and payment verification after this patch\"",
            },
        ],
    }),
    troubleshooting: page({
        id: "troubleshooting",
        label: "Troubleshooting",
        group: "Operate",
        title: "Troubleshooting",
        summary: "Fix common install, prompt, build, and workflow problems when Nap is not behaving the way you expect.",
        sections: [
            {
                id: "command-not-found",
                title: "Command not found",
                body: [
                    "If `nap` is not found after installation, the most likely issue is PATH configuration. Confirm the package is installed globally, check the npm global binary directory, and open a new terminal. If you use nvm, make sure you are using the same Node version where Nap was installed.",
                    "Once `nap --help` works, move into your project root and try a read-only prompt first.",
                ],
                code: "npm list -g nap-cli\nnpm bin -g\nwhich nap\nnap --help",
            },
            {
                id: "messy-patches",
                title: "Messy patches",
                body: [
                    "If Nap changes too much, stop the session and narrow the task. Name the exact files it may touch and ask for the smallest possible patch. You can also ask it to revert only its own last change if you want to continue carefully.",
                    "Messy patches usually come from broad prompts. Replace `make this page better` with `change the pricing toggle animation only` or `remove the border below dashboard headers only`.",
                ],
                code: "nap \"stop. Do not edit more files. Show the current diff and propose a smaller patch.\"",
            },
            {
                id: "build-failures",
                title: "Build failures",
                body: [
                    "When a build fails, give Nap the command and the error output. It should identify the failing file, explain the cause, patch only what is necessary, and rerun the command. If the failure is caused by unrelated local edits, ask Nap not to touch them.",
                    "This pattern is reliable because it connects the patch to a real verification step instead of a guess.",
                ],
                code: "npm run build\nnap \"fix this build error only. Do not touch unrelated modified files. Rerun npm run build.\"",
            },
        ],
    }),
};

export const docsSlugs = Object.keys(docsPages);
