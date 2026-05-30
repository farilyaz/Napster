import { assetPath } from "@/lib/assets";
export type DocsMedia = {
    src: string;
    alt: string;
    caption: string;
    type?: "image" | "video";
    poster?: string;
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
        title: "Commands",
        items: [
            { label: "agent", id: "command-agent" },
            { label: "plan", id: "command-plan" },
            { label: "debug", id: "command-debug" },
            { label: "subagents", id: "command-subagents" },
            { label: "security", id: "command-security" },
            { label: "code review", id: "command-codereivew" },
            { label: "test", id: "command-test" },
            { label: "skills", id: "command-skills" },
            { label: "mcp plugins", id: "command-mcp-plugins" },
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
                    src: assetPath("/videos/security.mp4"),
                    type: "video",
                    poster: assetPath("/images/a1.png"),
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
    "command-agent": page({
        id: "command-agent",
        label: "agent",
        group: "Commands",
        title: "agent",
        summary: "Use agent when you want Nap to choose the right coding agent behavior for a focused implementation or investigation task.",
        sections: [
            {
                id: "what-agent-does",
                title: "What agent does",
                body: [
                    "agent is the command for starting a focused coding agent run. Use it when you want Nap to read the repository, understand the request, choose the right files, and move through the normal engineering loop of inspect, edit, verify, and summarize.",
                    "The command is useful because it gives the session a clear role. Instead of treating every request like a loose chat, agent frames the work as a real coding task with repository context, constraints, and a measurable finish line.",
                    "Think of agent as the default production mode. It is strong for UI fixes, API changes, docs updates, database wiring, and narrow implementation work where you want a patch you can review.",
                ],
                bullets: [
                    "Use it for focused implementation tasks that should end in a clean diff.",
                    "Give it the files, route, bug report, or product behavior you care about.",
                    "Add boundaries when certain areas must not change.",
                    "Name the verification command if you already know it.",
                ],
                code: "agent fix the pricing page card spacing. Only edit app/pricing/page.tsx and run npm run build.",
                image: {
                    src: assetPath("/images/commands/1.svg"),
                    alt: "Nap agent command workflow",
                    caption: "agent turns a loose request into a scoped coding run with inspection, patching, and verification.",
                },
            },
            {
                id: "how-to-use-agent",
                title: "How to use it well",
                body: [
                    "A good agent request includes context, goal, limits, and verification. Context tells Nap where to look. Goal tells it what outcome should change. Limits protect unrelated files. Verification keeps the answer grounded in a real command instead of a confident guess.",
                    "If you are not sure where the bug lives, ask agent to inspect first. That lets Nap map the code before it edits anything. For payment, auth, organization, billing, and database work, this inspection-first habit is especially important.",
                ],
                code: "agent inspect the dashboard organization flow. Explain the files involved first, then make the smallest safe patch.",
            },
            {
                id: "agent-handoff",
                title: "What the handoff should include",
                body: [
                    "A completed agent task should end with files changed, behavior changed, commands run, and anything still unverified. The summary should be short enough to read, but specific enough that another engineer can understand what happened without rereading the entire session.",
                    "If Nap could not run a check because credentials, environment variables, or external services were missing, the handoff should say that clearly and give you a manual checklist. Honest uncertainty is part of a good agent workflow.",
                ],
                code: "agent summarize this patch with changed files, checks run, and residual risks before I commit.",
            },
        ],
    }),
    "command-plan": page({
        id: "command-plan",
        label: "plan",
        group: "Commands",
        title: "plan",
        summary: "Use plan before risky work so Nap explains the route, tradeoffs, and smallest safe implementation path.",
        sections: [
            {
                id: "what-plan-does",
                title: "What plan does",
                body: [
                    "plan asks Nap to slow down and think before editing. It is designed for tasks where the wrong first move could create a messy diff, break a sensitive flow, or hide an important product decision inside code changes.",
                    "A good plan names the files likely involved, the assumptions Nap is making, the possible approaches, and the recommended path. It should also call out what needs confirmation before implementation. The goal is not bureaucracy. The goal is to make the work understandable before it becomes a diff.",
                    "Use plan when you are touching authentication, payments, database migrations, organization permissions, dashboard data, CLI auth, or any page where the behavior is not obvious yet.",
                ],
                bullets: [
                    "Ask for a plan before high-risk changes.",
                    "Use it when the implementation path is unclear.",
                    "Ask it to compare options when multiple approaches are possible.",
                    "Turn the plan into an agent task only after the direction feels right.",
                ],
                code: "plan add organization invites with accept links. Explain Supabase tables, API routes, and security risks before editing.",
                image: {
                    src: assetPath("/images/commands/2.svg"),
                    alt: "Nap plan command workflow",
                    caption: "plan keeps bigger changes deliberate by separating reasoning from implementation.",
                },
            },
            {
                id: "plan-output",
                title: "What a good plan looks like",
                body: [
                    "The plan should be concrete. Instead of saying `update the dashboard`, it should say which components, API routes, and tables matter. Instead of saying `fix auth`, it should explain session state, redirects, callback handling, and how success will be verified.",
                    "For frontend work, the plan should preserve the existing visual language unless you ask for a redesign. For backend work, it should explain data flow and permissions. For migrations, it should identify destructive changes and rollback considerations.",
                ],
                code: "plan redesign the mobile docs navigation. Keep desktop unchanged. Include risks and exact files before implementation.",
            },
            {
                id: "plan-to-action",
                title: "Move from plan to action",
                body: [
                    "After plan gives you a direction, you can ask Nap to implement the recommended option. If the plan is too broad, narrow it. If it missed a constraint, add it. The best plans become small, reviewable tasks.",
                    "Do not treat the plan as a final answer when the user asked for implementation. Treat it as a shared map. Once the path is safe, use agent to execute it and run the verification command.",
                ],
                code: "agent implement option 2 from the plan. Only touch the docs shell and run npm run build.",
            },
        ],
    }),
    "command-debug": page({
        id: "command-debug",
        label: "debug",
        group: "Commands",
        title: "debug",
        summary: "Use debug when something is failing and you want Nap to reproduce, isolate, patch, and verify the cause.",
        sections: [
            {
                id: "what-debug-does",
                title: "What debug does",
                body: [
                    "debug is for failures, not guesses. Give Nap the error text, the failing command, the page path, the browser behavior, or the exact thing you expected to happen. The more concrete the failure signal is, the faster Nap can isolate the cause.",
                    "A debugging run should move through evidence. First, capture the error. Second, identify likely files. Third, make the smallest patch. Fourth, rerun the failing command or explain how to manually verify the behavior.",
                    "This command is especially helpful for build errors, hydration warnings, broken redirects, payment verification failures, Supabase foreign key errors, image layout bugs, and mobile responsive issues.",
                ],
                bullets: [
                    "Paste the exact error whenever possible.",
                    "Tell Nap whether it may edit files or should inspect only.",
                    "Ask it to avoid unrelated dirty files.",
                    "Require the failing command to be rerun after the patch.",
                ],
                code: "debug npm run build is failing. Fix the TypeScript error only, avoid unrelated local changes, and rerun the build.",
                image: {
                    src: assetPath("/images/commands/3.svg"),
                    alt: "Nap debug command workflow",
                    caption: "debug follows evidence: reproduce the failure, find the cause, patch narrowly, and verify.",
                },
            },
            {
                id: "debug-with-logs",
                title: "Debug with logs",
                body: [
                    "Logs are not noise. They are clues. When you provide the full error, Nap can avoid searching randomly and focus on the failing file, route, or API boundary. If the error mentions a line number, keep it. If it mentions server versus client behavior, keep that too.",
                    "For browser errors, describe what you clicked before the issue appeared. For auth and payment errors, include whether you were logged in, which provider was used, and whether the failure happened before or after redirect.",
                ],
                code: "debug after Google login the callback flashes a bad loading page before dashboard. Make that interim state clean.",
            },
            {
                id: "debug-safely",
                title: "Debug safely",
                body: [
                    "Debugging can become dangerous when the patch expands beyond the failure. If Nap starts changing copy, layout, schema, and API behavior in one pass, stop and narrow the task. A good debug patch changes the smallest thing that explains the failure.",
                    "When the failure touches production data, ask for a read-only explanation first. You can always move to implementation after the cause is clear.",
                ],
                code: "debug read-only: explain why this Supabase foreign key violation happens before changing schema or API code.",
            },
        ],
    }),
    "command-subagents": page({
        id: "command-subagents",
        label: "subagents",
        group: "Commands",
        title: "subagents",
        summary: "Use subagents to split a larger engineering problem into focused parallel research, implementation, and review lanes.",
        sections: [
            {
                id: "what-subagents-do",
                title: "What subagents does",
                body: [
                    "subagents is useful when one task has multiple independent threads. Instead of one agent trying to hold everything at once, Nap can separate investigation, implementation, review, testing, and documentation into smaller lanes.",
                    "This is not a license to make chaotic changes. Subagents work best when every lane has a narrow responsibility and a clear merge point. One subagent might inspect auth. Another might inspect billing. A reviewer subagent can then compare the final patch against the original request.",
                    "Use this command for large codebases, multi-area bugs, broad security audits, migration planning, or when you want one lane to implement and another lane to review.",
                ],
                bullets: [
                    "Give each subagent a specific job.",
                    "Avoid letting multiple agents edit the same file at the same time.",
                    "Use one final owner to merge conclusions into a clean patch.",
                    "Ask for findings first when the task is exploratory.",
                ],
                code: "subagents inspect auth, payments, and organization permissions separately. Return findings first; do not edit yet.",
                image: {
                    src: assetPath("/images/commands/4.svg"),
                    alt: "Nap subagents command workflow",
                    caption: "subagents separates complex work into focused lanes so the final patch stays reviewable.",
                },
            },
            {
                id: "subagent-patterns",
                title: "Useful patterns",
                body: [
                    "A strong pattern is researcher, implementer, reviewer. The researcher maps the code. The implementer makes the smallest patch. The reviewer looks for regressions, missed tests, and unrelated changes. This keeps the final answer grounded.",
                    "Another useful pattern is frontend, backend, database. That split works when a feature touches UI, API routes, and Supabase tables. Each lane can explain its assumptions before the final implementation begins.",
                ],
                code: "subagents create three lanes: frontend dashboard UI, API routes, and Supabase schema. Summarize conflicts before editing.",
            },
            {
                id: "subagent-risks",
                title: "Avoid noisy swarms",
                body: [
                    "Subagents can create noise if the task is too small. Do not use them for a one-line style change or a single broken import. The overhead only pays off when the work benefits from separate perspectives.",
                    "When subagents disagree, ask Nap to surface the tradeoff instead of silently choosing. The disagreement may reveal a hidden product decision or a risky assumption.",
                ],
                code: "subagents review this payment patch from security and product perspectives. Do not change files; list disagreements clearly.",
            },
        ],
    }),
    "command-security": page({
        id: "command-security",
        label: "security",
        group: "Commands",
        title: "security",
        summary: "Use security to inspect sensitive code paths with a security-first lens before changes reach production.",
        sections: [
            {
                id: "what-security-does",
                title: "What security does",
                body: [
                    "security asks Nap to review code for abuse paths, trust boundaries, and production risk. It is not just a style review. It should look at who can call a route, what data they can affect, whether server checks exist, and whether client-controlled values are trusted.",
                    "Use it around auth, OTP, OAuth callbacks, Supabase RLS, service-role usage, organization membership, Razorpay verification, file uploads, secrets, webhooks, and usage tracking. These are the places where a small mistake can become a real incident.",
                    "A good security run returns findings with risk, impact, evidence, and a fix path. If there are no findings, it should say what was reviewed and what still could not be proven locally.",
                ],
                bullets: [
                    "Prefer read-only review before edits.",
                    "Ask for file and line references when possible.",
                    "Separate high-risk findings from cleanup suggestions.",
                    "Require manual verification steps for auth and payment behavior.",
                ],
                code: "security review app/api and Supabase usage for auth bypasses, service-role leaks, and payment verification mistakes. No edits.",
                image: {
                    src: assetPath("/images/commands/5.svg"),
                    alt: "Nap security command workflow",
                    caption: "security reviews trust boundaries before risky code reaches users.",
                },
            },
            {
                id: "security-findings",
                title: "Finding format",
                body: [
                    "Security findings should be actionable. A vague statement like `this might be insecure` is not enough. Ask Nap to explain the actor, the abused behavior, the affected data, and the smallest patch that reduces the risk.",
                    "For Supabase, the review should mention table ownership, RLS assumptions, foreign keys, and whether a route uses user auth or service-role access. For payments, it should explain server-side verification and how subscriptions are updated.",
                ],
                code: "security return findings as severity, file, risk, reproduction idea, and smallest fix. Do not include generic advice.",
            },
            {
                id: "security-patches",
                title: "Patch carefully",
                body: [
                    "If a finding is real, patch carefully. Avoid broad rewrites that make review harder. Security patches should usually be smaller than feature patches because reviewers need to reason about every changed line.",
                    "After the patch, ask for a verification checklist. Some security behavior cannot be fully proven by a build command, especially OAuth, webhooks, and provider callbacks.",
                ],
                code: "agent fix only the missing organization admin check found by security. Run npm run build and provide manual tests.",
            },
        ],
    }),
    "command-codereivew": page({
        id: "command-codereivew",
        label: "code review",
        group: "Commands",
        title: "code review",
        summary: "Use code review for teammate-style patch review: behavior first, regressions second, style last.",
        sections: [
            {
                id: "what-codereivew-does",
                title: "What code review does",
                body: [
                    "code review is for reviewing changes before they land. It should focus on bugs, behavioral regressions, missing tests, security issues, data correctness, and whether the patch actually satisfies the request.",
                    "A strong review is not a rewrite. It should identify problems with severity and evidence. If the patch is good, it should say so and mention any residual risks. If the patch is risky, it should point to the exact file or behavior that needs another pass.",
                    "Use this command after Nap edits files, before committing, or when reviewing a teammate's branch. It is especially helpful for auth, payments, billing dashboards, organization membership, and mobile responsive changes.",
                ],
                bullets: [
                    "Ask for findings first, ordered by severity.",
                    "Tell Nap whether it should edit or only review.",
                    "Include the original user request if the review should check scope.",
                    "Run build or tests separately from the review if you need proof.",
                ],
                code: "code review the current diff. Findings first. Focus on regressions, missing tests, and unrelated changes.",
                image: {
                    src: assetPath("/images/commands/6.svg"),
                    alt: "Nap code review command workflow",
                    caption: "code review treats AI output like teammate output: useful, but still reviewed.",
                },
            },
            {
                id: "review-scope",
                title: "Review scope",
                body: [
                    "Scope is part of review. If the task asked for a mobile navbar change and the diff also changed pricing, that matters. Nap should call out unrelated edits, missing verification, and files that do not belong to the task.",
                    "For UI work, the review should include responsive behavior, focus states, accessibility, and whether desktop was preserved when the request was mobile-only. For backend work, it should include data ownership, error handling, and authorization.",
                ],
                code: "code review compare this diff against the request: mobile only, no desktop visual changes. Flag anything outside scope.",
            },
            {
                id: "review-to-fix",
                title: "Turn review into fixes",
                body: [
                    "After a review, do not fix everything blindly. Pick the real findings, then use agent for a targeted follow-up. Keep the review findings visible so the fix can be judged against them.",
                    "If the review finds no issues, ask for residual risk. A clean review can still have manual testing gaps, especially when browser, provider, or payment behavior is involved.",
                ],
                code: "agent fix only the P1 finding from code review. Do not address style notes in this patch.",
            },
        ],
    }),
    "command-test": page({
        id: "command-test",
        label: "test",
        group: "Commands",
        title: "test",
        summary: "Use test to run verification commands, interpret failures, and add targeted tests when they protect important behavior.",
        sections: [
            {
                id: "what-test-does",
                title: "What test does",
                body: [
                    "test connects Nap's work to proof. It can run build commands, lint checks, unit tests, type checks, or a focused test command for the area being changed. It can also explain failures and propose the smallest fix.",
                    "Testing is not only about automated test files. For UI, OAuth, payment, and dashboard behavior, a manual checklist may be the right output. The important thing is that Nap clearly separates what was verified from what still needs human checking.",
                    "Use test after implementation, before committing, and any time a change touches behavior that can regress quietly.",
                ],
                bullets: [
                    "Name the command you expect to pass.",
                    "Ask Nap to explain failures before patching.",
                    "Prefer focused tests over broad, slow commands when possible.",
                    "Ask for manual checks when credentials or providers are required.",
                ],
                code: "test run npm run build. If it fails, explain the cause before editing and rerun after the fix.",
                image: {
                    src: assetPath("/images/commands/7.svg"),
                    alt: "Nap test command workflow",
                    caption: "test keeps work honest by turning a patch into something verified.",
                },
            },
            {
                id: "add-tests",
                title: "Add tests carefully",
                body: [
                    "Add tests when they protect real behavior. A good test captures the thing that broke or the contract that must not change. Avoid adding brittle tests that only lock in implementation details.",
                    "For API routes, test status codes, auth requirements, and response shape. For helpers, test edge cases. For UI, use tests only where the project already has a stable testing pattern.",
                ],
                code: "test add a focused test for subscription currency conversion if the project already has a test setup.",
            },
            {
                id: "manual-checklists",
                title: "Manual checklists",
                body: [
                    "Some behavior needs a checklist. OAuth providers, Razorpay checkout, Supabase email templates, production redirects, and mobile browser layout often depend on external systems. Nap should say exactly what to click and what success looks like.",
                    "Manual testing is not a weakness. It is the right tool when the environment cannot be fully reproduced locally.",
                ],
                code: "test write a manual checklist for login providers, payment success, payment failure, and dashboard subscription display.",
            },
        ],
    }),
    "command-skills": page({
        id: "command-skills",
        label: "skills",
        group: "Commands",
        title: "skills",
        summary: "Use skills to load specialized Nap workflows for docs, spreadsheets, browser checks, design polish, or other focused work.",
        sections: [
            {
                id: "what-skills-do",
                title: "What skills does",
                body: [
                    "skills helps Nap switch into a specialized workflow when a task needs more than ordinary code editing. A skill can define how to inspect a browser, generate a document, work with spreadsheets, create images, or follow a repeatable project-specific process.",
                    "Use skills when the work has a known method. For example, frontend verification may need a browser workflow. A document task may need rendering and visual QA. A security checklist may need a strict findings format.",
                    "The point of skills is consistency. Instead of relying on memory, Nap can follow the same steps every time a particular kind of work appears.",
                ],
                bullets: [
                    "Use skills for repeatable workflows.",
                    "Prefer the smallest relevant skill rather than loading everything.",
                    "Ask Nap to say which skill it is using and why.",
                    "Create project-specific skills when your team repeats the same process often.",
                ],
                code: "skills use the browser workflow to verify the mobile navbar and include what you checked.",
                image: {
                    src: assetPath("/images/commands/8.svg"),
                    alt: "Nap skills command workflow",
                    caption: "skills gives Nap a repeatable method for specialized work instead of improvising every time.",
                },
            },
            {
                id: "skill-examples",
                title: "Skill examples",
                body: [
                    "A docs skill might require writing content, checking routes, updating search data, and running the build. A frontend skill might require preserving desktop, testing mobile breakpoints, and checking focus states. A security skill might require findings first and no edits until confirmed.",
                    "Skills are especially useful for teams because they encode taste and process. If your product has strong rules around spacing, rounded corners, colors, copy style, and verification, a skill can keep those rules close to the work.",
                ],
                code: "skills create a project workflow for pricing changes: preserve desktop, update payments carefully, run build, and push main.",
            },
            {
                id: "skills-vs-prompts",
                title: "Skills versus prompts",
                body: [
                    "A prompt is best for one task. A skill is best for a repeated pattern. If you keep writing the same instruction every week, turn it into a skill or project rule.",
                    "Do not overuse skills for tiny edits. If the task is simply changing one text string, a direct agent request is enough.",
                ],
                code: "agent make this one copy change only. No skill needed.",
            },
        ],
    }),
    "command-mcp-plugins": page({
        id: "command-mcp-plugins",
        label: "mcp plugins",
        group: "Commands",
        title: "mcp plugins",
        summary: "Use mcp plugins to connect Nap with external tools, local capabilities, and plugin-powered workflows when the task needs them.",
        sections: [
            {
                id: "what-mcp-plugins-do",
                title: "What mcp plugins does",
                body: [
                    "mcp plugins is for extending what Nap can safely do. MCP servers and plugins can expose browser automation, local app control, document tools, spreadsheet tools, project resources, or team-specific integrations.",
                    "Use this when the task needs a tool that ordinary code editing cannot provide. For example, checking a live local page benefits from browser automation. Working with a spreadsheet benefits from spreadsheet tooling. Managing recurring project workflows may need a plugin.",
                    "The important rule is to use tools deliberately. A plugin should help the task, not create extra complexity. If a normal file edit and build command are enough, keep the workflow simple.",
                ],
                bullets: [
                    "Use plugins when a task needs capabilities beyond editing files.",
                    "Prefer official or project-approved tools for sensitive workflows.",
                    "Do not connect tools to sensitive data unless the task requires it.",
                    "Keep tool usage visible in the final summary.",
                ],
                code: "mcp plugins use browser verification for localhost after the navbar change. Check mobile and desktop behavior.",
                image: {
                    src: assetPath("/images/commands/9.svg"),
                    alt: "Nap mcp plugins command workflow",
                    caption: "mcp plugins connects Nap to extra capabilities only when the task genuinely needs them.",
                },
            },
            {
                id: "when-to-use-tools",
                title: "When to use tools",
                body: [
                    "Use tools when they reduce uncertainty. A browser check can confirm that a menu opens. A document renderer can confirm that a generated file looks correct. A spreadsheet tool can validate formulas. These checks are more useful than guessing from code alone.",
                    "For security-sensitive work, be careful. Tools that read external accounts, send messages, upload files, or alter cloud resources should be used only when the user clearly wants that action.",
                ],
                code: "mcp plugins inspect available project resources before changing the Supabase migration file.",
            },
            {
                id: "plugin-handoff",
                title: "Plugin handoff",
                body: [
                    "When a plugin or MCP tool is used, the handoff should say what was checked and what was not. If browser verification failed because localhost was blocked, say that. If a plugin was not available, explain the fallback.",
                    "This keeps the work honest. Tools are powerful, but the user should never have to guess whether a result came from a real check or from reading code.",
                ],
                code: "mcp plugins summarize which tools were used, what they verified, and any blocked checks.",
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
