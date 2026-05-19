export type DocsSection = {
    id: string;
    title: string;
    body: string[];
    code?: string;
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
        title: "Use Nap CLI",
        items: [
            { label: "Interactive mode", id: "interactive" },
            { label: "Prompting", id: "prompting" },
            { label: "Commands", id: "commands" },
            { label: "Slash commands", id: "slash" },
            { label: "Models", id: "models" },
            { label: "Images", id: "images" },
            { label: "Code review", id: "review" },
            { label: "Subagents", id: "subagents" },
        ],
    },
    {
        title: "Extend",
        items: [
            { label: "Web search", id: "web-search" },
            { label: "Cloud tasks", id: "cloud" },
            { label: "Scripting", id: "scripting" },
            { label: "MCP", id: "mcp" },
            { label: "Git workflows", id: "git" },
        ],
    },
    {
        title: "Configure",
        items: [
            { label: "Sandbox", id: "sandbox" },
            { label: "Approvals", id: "approvals" },
            { label: "Config", id: "config" },
            { label: "Rules", id: "rules" },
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
        summary: "Understand what Nap does, where it fits in your workflow, and how to use it safely inside production repositories.",
        sections: [
            {
                id: "what-nap-does",
                title: "What Nap does",
                body: [
                    "Nap CLI is a terminal-first coding agent. It can inspect a repository, understand local files, suggest a plan, apply focused edits, run commands, and summarize the result for review.",
                    "It is built for real projects rather than isolated snippets. Nap works best when it can see package files, source folders, tests, Git state, and the commands your team already uses.",
                ],
            },
            {
                id: "safe-default",
                title: "Safe default workflow",
                body: [
                    "Use Nap as a careful pair programmer: inspect first, plan when the change is risky, patch narrowly, verify with project commands, then review the diff before committing.",
                    "For authentication, payments, database policies, secrets, migrations, and destructive commands, ask Nap to slow down and explain the plan before it edits files.",
                ],
            },
            {
                id: "best-use-cases",
                title: "Best use cases",
                body: [
                    "Nap is useful for codebase exploration, feature work, bug fixes, refactors, local review, security audits, documentation updates, and turning vague tasks into concrete patches.",
                ],
            },
        ],
    }),
    quickstart: page({
        id: "quickstart",
        label: "Quickstart",
        group: "Start",
        title: "Quickstart",
        summary: "Install Nap, open a project, sign in, and run a small task end to end.",
        sections: [
            {
                id: "install-command",
                title: "Install the CLI",
                body: ["Install Nap globally so the command is available from any project directory."],
                code: "npm i -g nap-cli",
            },
            {
                id: "open-project",
                title: "Open a project",
                body: ["Run Nap from the repository root. This gives it access to source files, tests, scripts, and Git context."],
                code: "cd path/to/project\nnap",
            },
            {
                id: "first-loop",
                title: "Run the first loop",
                body: ["Start with a narrow request. Ask Nap to inspect the relevant area before it edits anything, then have it run the relevant check."],
                code: "nap \"inspect the login flow, suggest the smallest safe cleanup, then run npm run build\"",
            },
        ],
    }),
    install: page({
        id: "install",
        label: "Install",
        group: "Start",
        title: "Install Nap CLI",
        summary: "Set up and upgrade the CLI from npm.",
        sections: [
            { id: "global-install", title: "Global install", body: ["The global npm install is the simplest setup for daily use."], code: "npm i -g nap-cli" },
            { id: "verify-install", title: "Verify install", body: ["If the command is not found, reopen your terminal and confirm npm global binaries are on your PATH."], code: "nap --help\nnpm list -g nap-cli" },
            { id: "upgrade", title: "Upgrade", body: ["Install the latest package when you want current fixes and workflow improvements."], code: "npm i -g nap-cli@latest" },
        ],
    }),
    "first-task": page({
        id: "first-task",
        label: "First task",
        group: "Start",
        title: "Run your first task",
        summary: "Give Nap a scoped goal, a boundary, and a verification command.",
        sections: [
            { id: "task-shape", title: "Task shape", body: ["A useful task includes context, goal, constraints, and verification. This keeps the result reviewable."], code: "nap \"fix the failing dashboard build. Do not change auth. Run npm run build.\"" },
            { id: "inspect-before-edit", title: "Inspect before edit", body: ["For unfamiliar code, ask Nap to explain what it found before applying a patch. This reduces surprise changes."], code: "nap \"inspect the payment flow and explain the risky files before editing\"" },
            { id: "review-result", title: "Review the result", body: ["After Nap edits files, inspect the diff yourself. Treat the summary as a guide, not a replacement for review."], code: "git diff" },
        ],
    }),
    interactive: page({
        id: "interactive",
        label: "Interactive mode",
        group: "Use Nap CLI",
        title: "Interactive mode",
        summary: "Use a conversation to inspect, plan, patch, and verify work inside one focused session.",
        sections: [
            { id: "session-flow", title: "Session flow", body: ["A good session moves through inspect, plan, edit, verify, and summarize. Keep one goal active at a time."], code: "nap\n> inspect the pricing page payment flow\n> plan the safest fix\n> implement it and run npm run build" },
            { id: "clarify", title: "Clarify intent", body: ["If Nap starts drifting, ask it to restate the task, constraints, and next action before continuing."], code: "> restate the goal and do not edit until I confirm" },
            { id: "handoff", title: "Handoff", body: ["End with a concise summary of files changed, checks run, and any remaining risk."], code: "> summarize the changes and tests run" },
        ],
    }),
    prompting: page({
        id: "prompting",
        label: "Prompting",
        group: "Use Nap CLI",
        title: "Prompting Nap",
        summary: "Write prompts that produce small, accurate, verifiable patches.",
        sections: [
            { id: "context", title: "Give context", body: ["Name the feature, route, component, command output, or bug behavior. Specific context produces better patches."], code: "nap \"in app/api, fix the webhook signature check. Do not change pricing UI.\"" },
            { id: "constraints", title: "Add constraints", body: ["Say what should not change. This is especially useful when style, copy, auth, or database behavior must remain stable."], code: "Do not change navbar layout. Only update the payment verification route." },
            { id: "verification", title: "Ask for verification", body: ["Tell Nap which command proves the work is done. If there is no automated check, ask for a manual checklist."], code: "Run npm run build before final handoff." },
        ],
    }),
    commands: page({
        id: "commands",
        label: "Commands",
        group: "Use Nap CLI",
        title: "Commands",
        summary: "Run Nap directly for narrow tasks, reviews, and repeatable checks.",
        sections: [
            { id: "direct-command", title: "Direct command", body: ["Use direct prompts for one-off work that does not need a long conversation."], code: "nap \"summarize this repository architecture\"" },
            { id: "review-command", title: "Review command", body: ["Ask Nap to inspect local changes before you commit."], code: "git diff\nnap \"review this diff for security and regressions\"" },
            { id: "exec", title: "Exec style", body: ["Use exec-style prompts for predictable script-like tasks such as explaining failing tests or generating release notes."], code: "nap exec \"summarize the failing tests and likely files to inspect\"" },
        ],
    }),
    slash: page({
        id: "slash",
        label: "Slash commands",
        group: "Use Nap CLI",
        title: "Slash commands",
        summary: "Use session controls without restarting the CLI.",
        sections: [
            { id: "status", title: "Status", body: ["Check current model, permissions, workspace, and session state."], code: "/status" },
            { id: "model", title: "Model", body: ["Switch model or reasoning settings when task complexity changes."], code: "/model" },
            { id: "permissions", title: "Permissions", body: ["Review or change what Nap can read, write, or run."], code: "/permissions\n/approve" },
        ],
    }),
    models: page({
        id: "models",
        label: "Models",
        group: "Use Nap CLI",
        title: "Models and reasoning",
        summary: "Match reasoning depth to task risk and complexity.",
        sections: [
            { id: "simple-tasks", title: "Simple tasks", body: ["Use lighter settings for copy edits, small CSS changes, simple refactors, and quick explanations."] },
            { id: "risky-tasks", title: "Risky tasks", body: ["Use deeper reasoning for auth, payments, migrations, database access, production config, or multi-file architecture changes."], code: "nap --model best --reasoning high \"audit payment callbacks and Supabase RLS assumptions\"" },
            { id: "team-defaults", title: "Team defaults", body: ["Write preferred model settings into project rules so everyone gets consistent behavior." ] },
        ],
    }),
    images: page({
        id: "images",
        label: "Images",
        group: "Use Nap CLI",
        title: "Images and screenshots",
        summary: "Use visual references for UI implementation and review.",
        sections: [
            { id: "screenshots", title: "Screenshots", body: ["Screenshots help Nap reason about spacing, hierarchy, overflow, typography, and contrast."], code: "nap \"use this screenshot as the target and fix spacing without changing copy\"" },
            { id: "mockups", title: "Mockups", body: ["Attach mockups when building a new page or component. State what should be matched exactly and what can be adapted."] },
            { id: "visual-review", title: "Visual review", body: ["Ask Nap to compare the current UI against a reference and make the smallest patch that improves the mismatch."] },
        ],
    }),
    review: page({
        id: "review",
        label: "Code review",
        group: "Use Nap CLI",
        title: "Code review",
        summary: "Use Nap as a local pre-commit reviewer.",
        sections: [
            { id: "findings-first", title: "Findings first", body: ["Ask for bugs, regressions, missing tests, and security risks before summary or praise."], code: "nap \"review this diff. Findings first, with file references.\"" },
            { id: "security-review", title: "Security review", body: ["Focus on auth, user input, secrets, permissions, payment callbacks, and database policies."] },
            { id: "follow-up", title: "Follow-up patch", body: ["If a finding is valid, ask Nap for the smallest safe patch and a verification command."] },
        ],
    }),
    subagents: page({
        id: "subagents",
        label: "Subagents",
        group: "Use Nap CLI",
        title: "Subagents",
        summary: "Split broad work into scoped lanes when responsibilities are independent.",
        sections: [
            { id: "when-to-use", title: "When to use", body: ["Use subagents for independent API, UI, test, docs, or review workstreams."] },
            { id: "ownership", title: "Ownership", body: ["Give each agent a clear file or responsibility boundary. Avoid multiple agents editing the same files."], code: "nap \"split this into API, UI, and verification agents with separate file ownership\"" },
            { id: "integration", title: "Integration", body: ["Review and integrate results carefully. Parallel work still needs one coherent final diff."] },
        ],
    }),
    "web-search": page({
        id: "web-search",
        label: "Web search",
        group: "Extend",
        title: "Web search",
        summary: "Use current external information when local knowledge may be stale.",
        sections: [
            { id: "when", title: "When to search", body: ["Search for current library APIs, security advisories, vendor docs, browser behavior, and framework changes."] },
            { id: "source-control", title: "Source control", body: ["Tell Nap which sources matter. Prefer official docs for technical implementation details."], code: "nap \"check the latest Next.js auth docs, then update our middleware safely\"" },
            { id: "local-first", title: "Local first", body: ["For project-specific questions, local code and tests usually matter more than the internet."] },
        ],
    }),
    cloud: page({
        id: "cloud",
        label: "Cloud tasks",
        group: "Extend",
        title: "Cloud tasks",
        summary: "Send longer-running or branch-based work away from the current terminal session.",
        sections: [
            { id: "task-shape", title: "Task shape", body: ["Cloud tasks should read like tickets: scope, branch, expected output, checks, and definition of done."] },
            { id: "reviewability", title: "Reviewability", body: ["The result should still be a normal patch with a clear summary and verification output."] },
            { id: "best-fit", title: "Best fit", body: ["Use cloud tasks for investigation, background cleanup, large reviews, or isolated refactors."] },
        ],
    }),
    scripting: page({
        id: "scripting",
        label: "Scripting",
        group: "Extend",
        title: "Scripting",
        summary: "Use Nap in repeatable workflows for summaries, reviews, and checks.",
        sections: [
            { id: "read-only", title: "Start read-only", body: ["Begin with scripts that summarize, explain, or review before allowing edits."], code: "nap exec \"summarize failing tests and likely files to inspect\"" },
            { id: "predictable", title: "Keep predictable", body: ["Script prompts should be narrow and should not grant broad rewrite permission."] },
            { id: "ci-style", title: "CI-style checks", body: ["Use scripts to prepare release notes, review generated diffs, or explain failed checks."] },
        ],
    }),
    mcp: page({
        id: "mcp",
        label: "MCP",
        group: "Extend",
        title: "MCP integrations",
        summary: "Connect Nap to trusted tools and context through MCP-style integrations.",
        sections: [
            { id: "useful-context", title: "Useful context", body: ["Docs, issue trackers, design systems, databases, and internal services can help when they are relevant to the task."] },
            { id: "least-access", title: "Least access", body: ["Only connect sources that are needed. More context can create more responsibility and more noise."] },
            { id: "tool-boundaries", title: "Tool boundaries", body: ["Tell Nap which tools it can read from and which actions require confirmation."] },
        ],
    }),
    git: page({
        id: "git",
        label: "Git workflows",
        group: "Extend",
        title: "Git workflows",
        summary: "Use Nap alongside ordinary Git habits.",
        sections: [
            { id: "inspect-status", title: "Inspect status", body: ["Ask Nap to read Git state before it edits so it does not confuse unrelated local work with its own changes."], code: "git status --short\ngit diff" },
            { id: "review-diff", title: "Review diff", body: ["Nap can summarize the diff and call out risky files before a commit."] },
            { id: "commit-summary", title: "Commit summary", body: ["Ask for a concise summary of what changed and what checks passed."] },
        ],
    }),
    sandbox: page({
        id: "sandbox",
        label: "Sandbox",
        group: "Configure",
        title: "Sandbox",
        summary: "Control where Nap can read, write, and run commands.",
        sections: [
            { id: "read-only", title: "Read-only", body: ["Use read-only access for exploration, explanation, and review-only sessions."] },
            { id: "workspace-write", title: "Workspace write", body: ["Allow edits inside the project while keeping external file system access restricted."], code: "nap --sandbox workspace-write" },
            { id: "full-access", title: "Full access", body: ["Reserve full access for trusted, deliberate workflows where you understand the risk."] },
        ],
    }),
    approvals: page({
        id: "approvals",
        label: "Approvals",
        group: "Configure",
        title: "Approvals",
        summary: "Decide when Nap should pause before taking action.",
        sections: [
            { id: "ask-first", title: "Ask first", body: ["Require approval for installs, migrations, deployments, destructive file operations, and external network calls."] },
            { id: "low-risk", title: "Low-risk edits", body: ["Small copy, docs, and styling changes can usually move faster with normal review."] },
            { id: "high-risk", title: "High-risk edits", body: ["Slow down around auth, payments, secrets, database access, and production configuration."] },
        ],
    }),
    config: page({
        id: "config",
        label: "Config",
        group: "Configure",
        title: "Config",
        summary: "Keep Nap behavior consistent across a repository.",
        sections: [
            { id: "project-notes", title: "Project notes", body: ["Document commands, architecture constraints, approval expectations, and risky areas."], code: "# nap project notes\n- Run npm run build before handoff\n- Do not edit payment routes without review" },
            { id: "defaults", title: "Defaults", body: ["Set default model, reasoning, sandbox, or approval preferences when your team has a standard workflow."] },
            { id: "maintenance", title: "Maintenance", body: ["Keep config short. It should guide Nap, not become a stale policy document."] },
        ],
    }),
    rules: page({
        id: "rules",
        label: "Rules",
        group: "Configure",
        title: "Rules",
        summary: "Write specific project rules that prevent common mistakes.",
        sections: [
            { id: "specific", title: "Be specific", body: ["Prefer concrete rules such as do not log secrets, keep API response shapes stable, and run build before handoff."] },
            { id: "style", title: "Style rules", body: ["Document naming, component structure, formatting, and design-system expectations."] },
            { id: "security", title: "Security rules", body: ["Mark sensitive folders and workflows that require a plan before editing."] },
        ],
    }),
    security: page({
        id: "security",
        label: "Security",
        group: "Configure",
        title: "Security",
        summary: "Use Nap to review risky surfaces with concrete, actionable output.",
        sections: [
            { id: "surfaces", title: "Risky surfaces", body: ["Focus on auth, payments, APIs, database policies, file uploads, secret handling, and permission checks."] },
            { id: "review-format", title: "Review format", body: ["Ask for risk, impact, reproduction path, and smallest safe fix."], code: "nap \"audit app/api for auth bypasses, unsafe input handling, and secret exposure\"" },
            { id: "human-review", title: "Human review", body: ["Nap can help find issues, but high-risk changes still need human judgment before shipping."] },
        ],
    }),
    troubleshooting: page({
        id: "troubleshooting",
        label: "Troubleshooting",
        group: "Configure",
        title: "Troubleshooting",
        summary: "Fix common install, command, and workflow issues.",
        sections: [
            { id: "command-not-found", title: "Command not found", body: ["Reopen your terminal and check npm global package installation."], code: "npm list -g nap-cli\nnap --help" },
            { id: "messy-output", title: "Messy output", body: ["Narrow the task, name exact files, paste the failing command, and ask Nap to inspect before editing."] },
            { id: "too-many-changes", title: "Too many changes", body: ["Stop and ask for a smaller patch. Review the diff before allowing more edits."] },
        ],
    }),
};

export const docsSlugs = Object.keys(docsPages);
