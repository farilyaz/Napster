"use client";

import Footer from "@/components/footer";
import Navbar from "@/components/navbar";
import Image from "next/image";
import Link from "next/link";
import { ReactNode, useEffect, useState } from "react";

const navigation = [
    {
        title: "Getting started",
        items: [
            { label: "Overview", id: "overview" },
            { label: "Install", id: "install" },
            { label: "Run", id: "run" },
            { label: "Upgrade", id: "upgrade" },
        ],
    },
    {
        title: "Work with Nap CLI",
        items: [
            { label: "Run interactively", id: "interactive" },
            { label: "Control model and reasoning", id: "models" },
            { label: "Image inputs", id: "images" },
            { label: "Local code review", id: "review" },
            { label: "Subagents", id: "subagents" },
            { label: "Web search", id: "web-search" },
            { label: "Cloud tasks", id: "cloud" },
            { label: "Scripting", id: "scripting" },
            { label: "MCP", id: "mcp" },
            { label: "Approval modes", id: "approvals" },
        ],
    },
    {
        title: "Configuration",
        items: [
            { label: "Config file", id: "config" },
            { label: "Rules", id: "rules" },
            { label: "Security", id: "security" },
            { label: "Troubleshooting", id: "troubleshooting" },
        ],
    },
];

const allIds = navigation.flatMap((group) => group.items.map((item) => item.id));

function CodeBlock({ children }: { children: string }) {
    return (
        <pre className="mt-5 overflow-x-auto rounded-2xl border border-white/10 bg-[#070707] px-5 py-4 font-mono text-sm leading-7 text-[#f5f5f5] shadow-[0_20px_80px_rgba(0,0,0,0.35)]">
            <code>{children}</code>
        </pre>
    );
}

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
    return (
        <section id={id} className="scroll-mt-28 border-b border-white/10 py-14 first:pt-0 last:border-b-0">
            <h2 className="text-3xl font-medium tracking-[-0.035em] text-white sm:text-4xl">{title}</h2>
            <div className="mt-6 space-y-5 text-base leading-8 text-[#b8b8b8] sm:text-lg sm:leading-9">
                {children}
            </div>
        </section>
    );
}

function DocsImage({ src, alt, caption }: { src: string; alt: string; caption: string }) {
    return (
        <figure className="my-8 overflow-hidden rounded-[2rem] border border-white/10 bg-[#0b0b0b] p-3">
            <Image src={src} alt={alt} width={1400} height={760} className="w-full rounded-[1.35rem] border border-white/10 object-cover" />
            <figcaption className="px-2 pb-2 pt-4 text-sm leading-6 text-[#858585]">{caption}</figcaption>
        </figure>
    );
}

function FeatureGrid() {
    const features = [
        ["Read", "Inspect files, routes, configs, tests, and error output before suggesting a change."],
        ["Change", "Apply scoped edits directly in your project when you are ready to move from plan to patch."],
        ["Run", "Use your local package scripts, test commands, and build checks to verify work."],
        ["Review", "Ask for a second pass focused on security, regressions, edge cases, and anti-slop quality."],
    ];

    return (
        <div className="my-8 grid gap-4 sm:grid-cols-2">
            {features.map(([title, description]) => (
                <div key={title} className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
                    <h3 className="text-lg font-medium text-white">{title}</h3>
                    <p className="mt-2 text-sm leading-6 text-[#9a9a9a]">{description}</p>
                </div>
            ))}
        </div>
    );
}

export default function DocsPage() {
    const [activeId, setActiveId] = useState("overview");

    useEffect(() => {
        const observer = new IntersectionObserver(
            (entries) => {
                const visible = entries
                    .filter((entry) => entry.isIntersecting)
                    .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];

                if (visible?.target.id) {
                    setActiveId(visible.target.id);
                }
            },
            { rootMargin: "-18% 0px -68% 0px", threshold: [0, 0.2, 0.45, 0.7] }
        );

        allIds.forEach((id) => {
            const element = document.getElementById(id);
            if (element) observer.observe(element);
        });

        return () => observer.disconnect();
    }, []);

    return (
        <div className="min-h-screen bg-black text-white">
            <Navbar />

            <main className="grid w-full grid-cols-1 gap-10 px-6 py-10 sm:px-10 lg:grid-cols-[300px_1fr] lg:px-20">
                <aside className="lg:sticky lg:top-16 lg:h-[calc(100vh-4rem)] lg:overflow-y-auto lg:border-r lg:border-white/10 lg:pr-8">
                    <Link href="/" className="text-sm text-[#8a8a8a] transition hover:text-white">Nap Code</Link>
                    <h1 className="mt-5 text-2xl font-medium tracking-[-0.03em]">Docs</h1>
                    <p className="mt-3 text-sm leading-6 text-[#8f8f8f]">
                        Guides and concepts for using Nap CLI as a security-focused coding agent in your terminal.
                    </p>

                    <nav className="mt-8 space-y-7" aria-label="Docs navigation">
                        {navigation.map((group) => (
                            <div key={group.title}>
                                <h2 className="px-3 text-sm font-medium text-[#777]">{group.title}</h2>
                                <div className="mt-2 flex flex-col gap-1">
                                    {group.items.map((item) => {
                                        const isActive = activeId === item.id;

                                        return (
                                            <a
                                                key={item.id}
                                                href={`#${item.id}`}
                                                onClick={() => setActiveId(item.id)}
                                                className={`rounded-xl border px-3 py-2 text-sm transition ${
                                                    isActive
                                                        ? "border-white/15 bg-white text-black"
                                                        : "border-transparent text-[#b8b8b8] hover:border-white/10 hover:bg-white/5 hover:text-white"
                                                }`}
                                            >
                                                {item.label}
                                            </a>
                                        );
                                    })}
                                </div>
                            </div>
                        ))}
                    </nav>
                </aside>

                <article className="mx-auto w-full max-w-5xl pb-20">
                    <div className="border-b border-white/10 pb-12">
                        <div className="flex flex-wrap items-center gap-2 text-sm text-[#8a8a8a]">
                            <span>Docs</span>
                            <span>/</span>
                            <span>Nap CLI</span>
                        </div>
                        <h1 className="mt-5 max-w-4xl text-5xl font-medium tracking-[-0.06em] text-white sm:text-7xl">
                            Nap CLI
                        </h1>
                        <p className="mt-6 max-w-4xl text-lg leading-8 text-[#b8b8b8] sm:text-xl sm:leading-9">
                            Pair with Nap in your terminal. Nap can inspect your repository, reason through tasks, edit files, run checks, review risky areas, and keep the work focused on secure, anti-slop code.
                        </p>
                        <DocsImage src="/images/docs.png" alt="Nap docs interface preview" caption="Nap CLI is documented around the way developers actually work: install, open a project, describe the task, review the change, and keep moving." />
                    </div>

                    <Section id="overview" title="Overview">
                        <p>
                            Nap CLI is a local coding agent for your terminal. It is meant to sit close to your codebase, package manager, tests, and Git workflow so you can ask for practical engineering work without leaving the environment where the project already runs.
                        </p>
                        <p>
                            Use Nap to understand unfamiliar code, build features, fix bugs, refactor messy areas, review risky changes, and turn vague implementation work into a scoped patch. The product is especially focused on security and anti-slop engineering: changes should be understandable, reviewable, and connected to the structure of your project.
                        </p>
                        <FeatureGrid />
                    </Section>

                    <Section id="install" title="Install">
                        <p>
                            Install Nap with npm. A global install makes the nap command available from any project folder, which is the simplest setup for day-to-day terminal use.
                        </p>
                        <CodeBlock>{"npm i -g nap-cli"}</CodeBlock>
                        <p>
                            If npm is not available, install Node.js first. npm ships with Node.js, so the normal Node installer is usually all you need. After installation, reopen your terminal so the new command is available on your PATH.
                        </p>
                    </Section>

                    <Section id="run" title="Run">
                        <p>
                            Run Nap from the root of the repository you want it to work on. This gives Nap access to the files, scripts, dependency manifests, and conventions that define the project.
                        </p>
                        <CodeBlock>{"cd path/to/your-project\nnap"}</CodeBlock>
                        <p>
                            You can also start with a direct task. Specific prompts usually produce better results than broad prompts. Mention the behavior, file area, test failure, or security concern you want Nap to focus on.
                        </p>
                        <CodeBlock>{"nap \"review the auth flow for security issues and suggest the smallest safe fixes\""}</CodeBlock>
                        <DocsImage src="/images/hero.png" alt="Nap CLI product preview" caption="Start from a project folder, give Nap a clear task, then review the plan and resulting edits before committing." />
                    </Section>

                    <Section id="upgrade" title="Upgrade">
                        <p>
                            Nap CLI will improve over time, so keep the global package current when you want the newest fixes and workflow improvements. Upgrading uses the same package name with the latest tag.
                        </p>
                        <CodeBlock>{"npm i -g nap-cli@latest"}</CodeBlock>
                        <p>
                            If a project depends on a specific version for team consistency, document that version in your repository notes or onboarding guide so everyone works from the same baseline.
                        </p>
                    </Section>

                    <Section id="interactive" title="Run interactively">
                        <p>
                            Interactive mode is the normal way to work with Nap. Start Nap, describe the task, ask clarifying follow-ups, and keep the thread focused until the work is complete. This is useful for debugging, feature work, refactors, and unfamiliar code exploration.
                        </p>
                        <p>
                            A good interactive session usually has three parts: first ask Nap to inspect the area, then ask for a plan, then let it implement a focused change. This keeps the workflow understandable and avoids giant patches that are hard to review.
                        </p>
                        <CodeBlock>{"nap\n> explain how billing is wired\n> plan the safest way to add yearly plans\n> implement the smallest patch and run the relevant checks"}</CodeBlock>
                    </Section>

                    <Section id="models" title="Control model and reasoning">
                        <p>
                            Coding tasks do not all need the same level of reasoning. A quick copy update, a security review, and a multi-file refactor have different risk levels. Use the model and reasoning settings your Nap installation provides to match the task to the amount of thinking required.
                        </p>
                        <p>
                            As a rule of thumb, use lighter settings for simple edits and deeper reasoning for architecture, authentication, payments, migrations, and anything that can break production behavior. If your team standardizes model choices, keep that preference in the project rules.
                        </p>
                        <CodeBlock>{"nap --model best --reasoning high \"review the payment webhook before launch\""}</CodeBlock>
                    </Section>

                    <Section id="images" title="Image inputs">
                        <p>
                            When visual context matters, attach or reference screenshots, product mocks, diagrams, or error captures. Image inputs are useful for frontend implementation, layout debugging, dashboard work, and converting design direction into code.
                        </p>
                        <p>
                            Tell Nap exactly what the image should be used for. For example, ask it to match spacing, fix a responsive issue, rebuild a component, or compare the current UI with a reference. The clearer the visual goal, the cleaner the patch.
                        </p>
                        <CodeBlock>{"nap \"use this screenshot as the target and fix the mobile hero spacing\""}</CodeBlock>
                        <DocsImage src="/images/evals.png" alt="Nap visual evaluation preview" caption="Visual references help Nap reason about UI details such as spacing, hierarchy, contrast, and responsive behavior." />
                    </Section>

                    <Section id="review" title="Run local code review">
                        <p>
                            Ask Nap to review your local changes before you commit. A review pass should focus on bugs, security issues, regressions, missing tests, unclear abstractions, and places where the implementation is more complex than it needs to be.
                        </p>
                        <p>
                            This is one of the best places to use Nap as a second set of eyes. It can compare the diff against the intent of the task, call out risky assumptions, and suggest smaller follow-up patches before the change reaches a pull request.
                        </p>
                        <CodeBlock>{"git diff\nnap \"review this diff for security issues, regressions, and anti-slop cleanup\""}</CodeBlock>
                    </Section>

                    <Section id="subagents" title="Use subagents">
                        <p>
                            Subagents help split larger work into smaller lanes. One agent can inspect the API, another can focus on UI, and another can review tests or security. This is useful when the task is broad but the responsibilities can be separated cleanly.
                        </p>
                        <p>
                            Keep subagent work scoped. Give each agent a clear ownership area and avoid asking multiple agents to edit the same files at the same time. The best subagent workflows feel like a small engineering team with clear boundaries.
                        </p>
                        <CodeBlock>{"nap \"split this refactor into API, UI, and test subagents with separate file ownership\""}</CodeBlock>
                    </Section>

                    <Section id="web-search" title="Web search">
                        <p>
                            Some tasks require current information: package APIs, framework changes, security advisories, browser behavior, or vendor documentation. When web search is available, ask Nap to verify those details instead of guessing from memory.
                        </p>
                        <p>
                            Use web search for facts that may have changed. For stable project-specific questions, local code and docs are usually more important than the internet. A good prompt tells Nap which sources matter and what decision the search should support.
                        </p>
                        <CodeBlock>{"nap \"check the latest Next.js middleware docs, then update our auth redirect safely\""}</CodeBlock>
                    </Section>

                    <Section id="cloud" title="Cloud tasks">
                        <p>
                            Cloud-style tasks are useful when you want work to continue away from your current terminal session, or when a team wants repeatable agent work connected to branches and review. Use this pattern for longer-running investigation, large refactors, or background cleanup.
                        </p>
                        <p>
                            Keep cloud tasks reviewable. Give the task a clear branch, expected output, test command, and definition of done. The result should still be a normal change that a developer can inspect before merging.
                        </p>
                    </Section>

                    <Section id="scripting" title="Scripting">
                        <p>
                            Nap can be used as part of repeatable workflows. For example, you may want a script that asks Nap to summarize failing tests, review a generated diff, or prepare release notes from recent commits.
                        </p>
                        <p>
                            Scripts should be narrow and predictable. Avoid giving a script broad permission to rewrite the project. Start with read-only or review-oriented automation, then expand only when the workflow proves safe.
                        </p>
                        <CodeBlock>{"nap exec \"summarize the failing tests and suggest the likely files to inspect\""}</CodeBlock>
                    </Section>

                    <Section id="mcp" title="Model Context Protocol">
                        <p>
                            MCP lets coding agents connect to additional tools and context. In a Nap workflow, MCP-style integrations can provide access to documentation, internal systems, issue trackers, design tools, databases, or other trusted sources.
                        </p>
                        <p>
                            Treat additional tools as additional responsibility. Only connect sources that are useful for the task, and be clear about what Nap should read or modify. More context is helpful only when it is relevant and controlled.
                        </p>
                    </Section>

                    <Section id="approvals" title="Approval modes">
                        <p>
                            Approval modes define how much Nap can do without asking. For exploration, keep it read-only and ask for explanations or plans. For routine edits, allow file changes but review the diff. For commands that install packages, alter data, delete files, or affect deployments, require explicit approval.
                        </p>
                        <p>
                            The safest default is simple: move quickly on low-risk code and slow down around auth, payments, production configuration, secrets, database migrations, and destructive shell commands.
                        </p>
                    </Section>

                    <Section id="config" title="Config file">
                        <p>
                            A config file helps make Nap behave consistently across a project. Use it to document preferred commands, important directories, model preferences, approval expectations, and files that require extra care.
                        </p>
                        <p>
                            Good configuration is short and practical. It should tell Nap how the project works, not become a giant policy document that nobody maintains.
                        </p>
                        <CodeBlock>{"# Example project notes\n- Run npm run build before final handoff\n- Do not change payment routes without review\n- Keep public component props backward compatible"}</CodeBlock>
                    </Section>

                    <Section id="rules" title="Rules">
                        <p>
                            Rules are project-level instructions that help Nap avoid common mistakes. Add rules for code style, architecture boundaries, security expectations, test requirements, and naming conventions.
                        </p>
                        <p>
                            Rules are most effective when they are specific. Instead of saying make code good, say do not introduce new global state, keep API responses backward compatible, or never log secrets.
                        </p>
                    </Section>

                    <Section id="security" title="Security">
                        <p>
                            Nap is designed for security-aware coding, but security still requires human judgment. Use Nap to inspect auth flows, API handlers, database access, payment callbacks, file uploads, secret handling, and permission checks.
                        </p>
                        <p>
                            Ask for concrete review output: what is risky, why it matters, how to reproduce it, and what the smallest safe fix would be. This keeps security review actionable instead of vague.
                        </p>
                        <CodeBlock>{"nap \"audit app/api for auth bypasses, unsafe input handling, and secret exposure\""}</CodeBlock>
                    </Section>

                    <Section id="troubleshooting" title="Troubleshooting">
                        <p>
                            If nap is not found after installation, reopen your terminal and confirm that npm global binaries are on your PATH. If the command still does not exist, check whether npm installed the package successfully.
                        </p>
                        <CodeBlock>{"npm list -g nap-cli\nnap --help"}</CodeBlock>
                        <p>
                            If Nap gives a messy answer, narrow the task. Point it to exact files, state what should not change, include the failing command, and ask it to inspect before editing. The more precise the task, the cleaner the result.
                        </p>
                    </Section>
                </article>
            </main>

            <Footer />
        </div>
    );
}
