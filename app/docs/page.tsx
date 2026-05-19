"use client";

import Footer from "@/components/footer";
import Navbar from "@/components/navbar";
import Image from "next/image";
import Link from "next/link";
import { ReactNode, useEffect, useState } from "react";

type IconName = "spark" | "terminal" | "shield" | "code" | "settings" | "layers" | "search" | "cloud" | "plug" | "git" | "image" | "review" | "key" | "team" | "wrench" | "check";

type NavItem = {
    label: string;
    id: string;
    icon: IconName;
};

const navigation: { title: string; items: NavItem[] }[] = [
    {
        title: "Start",
        items: [
            { label: "Overview", id: "overview", icon: "spark" },
            { label: "Quickstart", id: "quickstart", icon: "terminal" },
            { label: "Install", id: "install", icon: "code" },
            { label: "First task", id: "first-task", icon: "check" },
        ],
    },
    {
        title: "Use Nap CLI",
        items: [
            { label: "Interactive mode", id: "interactive", icon: "terminal" },
            { label: "Prompting", id: "prompting", icon: "spark" },
            { label: "Commands", id: "commands", icon: "code" },
            { label: "Slash commands", id: "slash", icon: "wrench" },
            { label: "Models", id: "models", icon: "layers" },
            { label: "Images", id: "images", icon: "image" },
            { label: "Code review", id: "review", icon: "review" },
            { label: "Subagents", id: "subagents", icon: "team" },
        ],
    },
    {
        title: "Extend",
        items: [
            { label: "Web search", id: "web-search", icon: "search" },
            { label: "Cloud tasks", id: "cloud", icon: "cloud" },
            { label: "Scripting", id: "scripting", icon: "terminal" },
            { label: "MCP", id: "mcp", icon: "plug" },
            { label: "Git workflows", id: "git", icon: "git" },
        ],
    },
    {
        title: "Configure",
        items: [
            { label: "Sandbox", id: "sandbox", icon: "shield" },
            { label: "Approvals", id: "approvals", icon: "key" },
            { label: "Config", id: "config", icon: "settings" },
            { label: "Rules", id: "rules", icon: "check" },
            { label: "Security", id: "security", icon: "shield" },
            { label: "Troubleshooting", id: "troubleshooting", icon: "wrench" },
        ],
    },
];

const allIds = navigation.flatMap((group) => group.items.map((item) => item.id));

function Icon({ name, className = "h-4 w-4" }: { name: IconName; className?: string }) {
    const iconClass = `${className} shrink-0`;

    if (name === "terminal") {
        return <svg viewBox="0 0 24 24" className={iconClass} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="m7 8 4 4-4 4" /><path d="M13 17h4" /><rect x="3.5" y="4.5" width="17" height="15" rx="2" /></svg>;
    }

    if (name === "shield") {
        return <svg viewBox="0 0 24 24" className={iconClass} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M12 3.5 19 6v5.5c0 4.1-2.8 7.6-7 9-4.2-1.4-7-4.9-7-9V6Z" /><path d="m9 12 2 2 4-4" /></svg>;
    }

    if (name === "code") {
        return <svg viewBox="0 0 24 24" className={iconClass} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="m9 7-5 5 5 5" /><path d="m15 7 5 5-5 5" /></svg>;
    }

    if (name === "settings") {
        return <svg viewBox="0 0 24 24" className={iconClass} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M12 8.5a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7Z" /><path d="M19 12a7 7 0 0 0-.1-1.2l2-1.5-2-3.5-2.4 1a7 7 0 0 0-2-1.2L14.2 3h-4.4l-.3 2.6a7 7 0 0 0-2 1.2l-2.4-1-2 3.5 2 1.5A7 7 0 0 0 5 12c0 .4 0 .8.1 1.2l-2 1.5 2 3.5 2.4-1a7 7 0 0 0 2 1.2l.3 2.6h4.4l.3-2.6a7 7 0 0 0 2-1.2l2.4 1 2-3.5-2-1.5c.1-.4.1-.8.1-1.2Z" /></svg>;
    }

    if (name === "layers") {
        return <svg viewBox="0 0 24 24" className={iconClass} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="m12 4 8 4-8 4-8-4Z" /><path d="m4 12 8 4 8-4" /><path d="m4 16 8 4 8-4" /></svg>;
    }

    if (name === "search") {
        return <svg viewBox="0 0 24 24" className={iconClass} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="10.5" cy="10.5" r="5.5" /><path d="m15 15 4.5 4.5" /></svg>;
    }

    if (name === "cloud") {
        return <svg viewBox="0 0 24 24" className={iconClass} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M7.5 18h9a4 4 0 0 0 .6-7.9 6 6 0 0 0-11.3 1.8A3.2 3.2 0 0 0 7.5 18Z" /></svg>;
    }

    if (name === "plug") {
        return <svg viewBox="0 0 24 24" className={iconClass} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M9 7V3" /><path d="M15 7V3" /><path d="M7 7h10v4a5 5 0 0 1-10 0Z" /><path d="M12 16v5" /></svg>;
    }

    if (name === "git") {
        return <svg viewBox="0 0 24 24" className={iconClass} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="7" cy="6" r="2" /><circle cx="17" cy="18" r="2" /><circle cx="7" cy="18" r="2" /><path d="M7 8v8" /><path d="M9 6h3a5 5 0 0 1 5 5v5" /></svg>;
    }

    if (name === "image") {
        return <svg viewBox="0 0 24 24" className={iconClass} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><rect x="4" y="5" width="16" height="14" rx="2" /><path d="m5 16 4.5-4 3.5 3 2-2 4 3.5" /><circle cx="15.5" cy="9" r="1" /></svg>;
    }

    if (name === "review") {
        return <svg viewBox="0 0 24 24" className={iconClass} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M5 5h14v10H8l-3 3Z" /><path d="m9 10 2 2 4-4" /></svg>;
    }

    if (name === "key") {
        return <svg viewBox="0 0 24 24" className={iconClass} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="8" cy="12" r="3" /><path d="M11 12h9" /><path d="M17 12v3" /><path d="M14 12v2" /></svg>;
    }

    if (name === "team") {
        return <svg viewBox="0 0 24 24" className={iconClass} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M8.5 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z" /><path d="M15.5 10a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z" /><path d="M3.5 19c.7-3.2 2.5-5 5-5s4.3 1.8 5 5" /><path d="M13.5 14.2c2.9.2 4.8 1.9 5.5 4.8" /></svg>;
    }

    if (name === "wrench") {
        return <svg viewBox="0 0 24 24" className={iconClass} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M14.5 5.5a4.5 4.5 0 0 0 4 6.7L10 20.5a2 2 0 0 1-2.8-2.8l8.3-8.4a4.5 4.5 0 0 0-1-3.8Z" /></svg>;
    }

    if (name === "check") {
        return <svg viewBox="0 0 24 24" className={iconClass} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="m5 12 4 4 10-10" /></svg>;
    }

    return <svg viewBox="0 0 24 24" className={iconClass} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M12 3v18" /><path d="M5 12h14" /></svg>;
}

function CodeBlock({ children }: { children: string }) {
    return (
        <pre className="mt-4 overflow-x-auto rounded-xl bg-[#070707] px-4 py-3 font-mono text-xs leading-6 text-[#ededed]">
            <code>{children}</code>
        </pre>
    );
}

function Section({ id, title, icon, children }: { id: string; title: string; icon: IconName; children: ReactNode }) {
    return (
        <section id={id} className="scroll-mt-24 py-10 first:pt-0">
            <div className="flex items-center gap-2 text-white">
                <Icon name={icon} />
                <h2 className="text-xl font-medium tracking-[-0.025em] text-white">{title}</h2>
            </div>
            <div className="mt-4 space-y-4 text-sm leading-7 text-[#a7a7a7]">
                {children}
            </div>
        </section>
    );
}

function MediaFrame({ src, alt, caption }: { src: string; alt: string; caption: string }) {
    return (
        <figure className="my-6 rounded-xl bg-[#0b0b0b] p-3">
            <Image src={src} alt={alt} width={1400} height={760} className="w-full rounded-lg object-cover" />
            <figcaption className="px-1 pt-3 text-xs leading-5 text-[#7c7c7c]">{caption}</figcaption>
        </figure>
    );
}

function VideoFrame() {
    return (
        <figure className="my-6 rounded-xl bg-[#0b0b0b] p-3">
            <video controls muted playsInline preload="metadata" className="w-full rounded-lg bg-black">
                <source src="/demo.mp4" type="video/mp4" />
            </video>
            <figcaption className="px-1 pt-3 text-xs leading-5 text-[#7c7c7c]">A short product preview is useful when onboarding teammates who have not used a terminal agent before.</figcaption>
        </figure>
    );
}

function Callout({ icon, title, children }: { icon: IconName; title: string; children: ReactNode }) {
    return (
        <div className="my-5 rounded-xl bg-[#0b0b0b] p-4">
            <div className="flex items-center gap-2 text-white">
                <Icon name={icon} />
                <h3 className="text-sm font-medium">{title}</h3>
            </div>
            <div className="mt-2 text-sm leading-7 text-[#9a9a9a]">{children}</div>
        </div>
    );
}

function FeatureGrid() {
    const features: { title: string; description: string; icon: IconName }[] = [
        { title: "Inspect", description: "Read files, diffs, routes, tests, package scripts, and terminal output before changing code.", icon: "search" },
        { title: "Patch", description: "Apply focused edits inside the current project and keep changes small enough to review.", icon: "code" },
        { title: "Verify", description: "Run builds, tests, linting, and project-specific checks before handing work back.", icon: "check" },
        { title: "Review", description: "Look for security issues, regressions, missing tests, brittle abstractions, and anti-slop cleanup.", icon: "review" },
    ];

    return (
        <div className="my-6 grid gap-3 sm:grid-cols-2">
            {features.map((feature) => (
                <div key={feature.title} className="rounded-xl bg-[#0b0b0b] p-4">
                    <div className="flex items-center gap-2 text-white">
                        <Icon name={feature.icon} />
                        <h3 className="text-sm font-medium">{feature.title}</h3>
                    </div>
                    <p className="mt-2 text-sm leading-6 text-[#8f8f8f]">{feature.description}</p>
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

            <main className="grid w-full grid-cols-1 gap-8 px-6 py-8 sm:px-10 lg:grid-cols-[280px_1fr] lg:px-20">
                <aside className="lg:sticky lg:top-16 lg:h-[calc(100vh-4rem)] lg:overflow-y-auto lg:pr-8">
                    <Link href="/" className="text-sm text-[#8a8a8a] transition hover:text-white">Nap Code</Link>
                    <h1 className="mt-4 text-xl font-medium tracking-[-0.025em]">Docs</h1>
                    <p className="mt-2 text-xs leading-6 text-[#8f8f8f]">
                        Terminal-first guides for using Nap CLI as a security-focused coding agent.
                    </p>

                    <nav className="mt-6 space-y-5" aria-label="Docs navigation">
                        {navigation.map((group) => (
                            <div key={group.title}>
                                <h2 className="px-3 text-xs font-medium text-[#6f6f6f]">{group.title}</h2>
                                <div className="mt-2 flex flex-col gap-1">
                                    {group.items.map((item) => {
                                        const isActive = activeId === item.id;

                                        return (
                                            <a
                                                key={item.id}
                                                href={`#${item.id}`}
                                                onClick={() => setActiveId(item.id)}
                                                className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition ${
                                                    isActive
                                                        ? "bg-[#1E1E1E] text-white"
                                                        : "text-[#9a9a9a] hover:bg-white/[0.06] hover:text-white"
                                                }`}
                                            >
                                                <Icon name={item.icon} className="h-3.5 w-3.5" />
                                                {item.label}
                                            </a>
                                        );
                                    })}
                                </div>
                            </div>
                        ))}
                    </nav>
                </aside>

                <article className="mx-auto w-full max-w-4xl pb-20">
                    <div className="pb-8">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#8a8a8a]">
                            <span>Docs</span>
                            <span>/</span>
                            <span>Nap CLI</span>
                        </div>
                        <h1 className="mt-4 max-w-3xl text-3xl font-medium tracking-[-0.045em] text-white sm:text-4xl">
                            Nap CLI
                        </h1>
                        <p className="mt-4 max-w-3xl text-sm leading-7 text-[#b8b8b8]">
                            Nap CLI is a local coding agent for terminal workflows. It helps inspect repositories, make focused edits, run checks, and review risky areas with a bias toward secure, anti-slop code.
                        </p>
                        <MediaFrame src="/images/docs.png" alt="Nap docs interface preview" caption="Use these docs as a working handbook: install Nap, open a project, describe the task, review the patch, and verify the result." />
                    </div>

                    <Section id="overview" title="Overview" icon="spark">
                        <p>
                            Nap is designed for the part of software work that happens inside a real repository. It can read local files, reason about project structure, propose changes, edit code, and run the commands your project already uses. Treat it like a careful pair programmer: give it context, ask for a plan when the task is large, and review the diff before shipping.
                        </p>
                        <p>
                            The docs are organized around the same workflow used by modern coding agents: quick setup, interactive tasks, command controls, customization, sandboxing, approvals, team rules, and security review. The structure follows the broad topic map of OpenAI Codex docs, adapted for Nap-specific commands and product language.
                        </p>
                        <FeatureGrid />
                    </Section>

                    <Section id="quickstart" title="Quickstart" icon="terminal">
                        <p>
                            Start from the root of a project. Nap works best when it can see package files, source folders, tests, config, and Git state from the same directory where you normally develop.
                        </p>
                        <CodeBlock>{"npm i -g nap-cli\ncd path/to/project\nnap"}</CodeBlock>
                        <p>
                            On first use, sign in with the website account you want associated with CLI usage. After that, begin with a small task and ask Nap to inspect before editing. This gives you a readable plan instead of a surprise patch.
                        </p>
                        <Callout icon="check" title="Good first prompt">
                            Ask for one narrow outcome: explain one module, fix one failing test, review one diff, or add one small feature. Save broad rewrites for later, after Nap has learned the project shape.
                        </Callout>
                    </Section>

                    <Section id="install" title="Install" icon="code">
                        <p>
                            Use npm for the standard global install. If your terminal cannot find `nap`, reopen the terminal and confirm npm global binaries are on your PATH.
                        </p>
                        <CodeBlock>{"npm i -g nap-cli\nnap --help"}</CodeBlock>
                        <p>
                            To upgrade, install the latest package again. Teams that need consistent versions should document the preferred CLI version in their onboarding notes or project rules.
                        </p>
                        <CodeBlock>{"npm i -g nap-cli@latest"}</CodeBlock>
                    </Section>

                    <Section id="first-task" title="First task" icon="check">
                        <p>
                            A strong first task includes the target area, the expected behavior, and the verification command. Nap should know what to inspect, what not to change, and how you will decide whether the work is done.
                        </p>
                        <CodeBlock>{"nap \"inspect the login flow, explain how OTP works, then suggest the smallest safe cleanup\"\nnap \"fix the failing dashboard build and run npm run build before final handoff\""}</CodeBlock>
                        <p>
                            If the task touches authentication, payments, database migrations, secrets, or destructive commands, ask for a plan first. This keeps high-risk work reviewable.
                        </p>
                    </Section>

                    <Section id="interactive" title="Interactive mode" icon="terminal">
                        <p>
                            Interactive mode is the main way to work with Nap. Start a session, ask it to inspect the code, clarify the goal, and then move from plan to patch. Keep the conversation attached to one task until the patch is verified.
                        </p>
                        <p>
                            A practical flow is: inspect, plan, edit, verify, summarize. If the output starts drifting, ask Nap to restate the current goal and constraints before continuing.
                        </p>
                        <CodeBlock>{"nap\n> inspect the pricing page payment flow\n> plan the safest fix for failed Razorpay verification\n> implement it and run npm run build"}</CodeBlock>
                        <VideoFrame />
                    </Section>

                    <Section id="prompting" title="Prompting" icon="spark">
                        <p>
                            Nap is only as useful as the task you give it. Include the symptom, the relevant command output, the file or route area, and the boundaries. For complex work, ask Nap to split the task into steps before editing.
                        </p>
                        <p>
                            The best prompts also define verification. Say which build, test, lint, or manual check matters. This encourages Nap to complete the loop instead of stopping after code edits.
                        </p>
                        <CodeBlock>{"nap \"review this diff for auth regressions. Do not rewrite styling. Run npm run build after the fix.\""}</CodeBlock>
                        <Callout icon="review" title="Prompt shape">
                            Use this pattern: context, goal, constraints, verification. Example: "In app/api, fix the webhook signature check. Do not change pricing UI. Verify with npm run build."
                        </Callout>
                    </Section>

                    <Section id="commands" title="Commands" icon="code">
                        <p>
                            Nap can run as an interactive terminal agent or as a direct command. Use direct commands for narrow tasks, quick reviews, summaries, and repeatable scripts.
                        </p>
                        <CodeBlock>{"nap \"summarize this repository architecture\"\nnap \"review git diff for security and missing tests\"\nnap exec \"explain why npm run build is failing\""}</CodeBlock>
                        <p>
                            Keep command-line usage predictable. If a command will change files, make that explicit. If it should only inspect, say read-only in the prompt.
                        </p>
                    </Section>

                    <Section id="slash" title="Slash commands" icon="wrench">
                        <p>
                            Slash commands are keyboard-first controls inside an interactive session. Use them to switch model settings, check status, change permissions, or steer the session without restarting Nap.
                        </p>
                        <CodeBlock>{"/status\n/model\n/permissions\n/approve"}</CodeBlock>
                        <p>
                            Use slash commands when you need to change how Nap is working, not what it is working on. For task changes, write a normal prompt so the intent stays visible in the transcript.
                        </p>
                    </Section>

                    <Section id="models" title="Models" icon="layers">
                        <p>
                            Match the reasoning level to the task. Copy changes and small CSS fixes can use faster settings. Architecture, payments, auth, migrations, and security review deserve deeper reasoning and a slower, more deliberate workflow.
                        </p>
                        <CodeBlock>{"nap --model best --reasoning high \"audit payment callbacks and Supabase RLS assumptions\""}</CodeBlock>
                        <p>
                            Teams should write down preferred model defaults in project rules, especially when cost, speed, or review depth matters.
                        </p>
                    </Section>

                    <Section id="images" title="Images" icon="image">
                        <p>
                            Use screenshots, mockups, diagrams, or error captures when visual context matters. Images are helpful for dashboard layouts, spacing, typography, responsive issues, and visual QA.
                        </p>
                        <MediaFrame src="/images/evals.png" alt="Visual evaluation preview" caption="Visual references help Nap reason about hierarchy, spacing, contrast, and implementation gaps." />
                        <CodeBlock>{"nap \"use this screenshot as the target. Fix spacing and borders without changing copy.\""}</CodeBlock>
                    </Section>

                    <Section id="review" title="Code review" icon="review">
                        <p>
                            Use Nap as a pre-commit reviewer. Ask it to inspect the diff for bugs, regressions, missing tests, unsafe data handling, and code that looks generated but not maintained.
                        </p>
                        <CodeBlock>{"git diff\nnap \"review this diff for security issues, regressions, and anti-slop cleanup\""}</CodeBlock>
                        <p>
                            Review prompts should ask for findings first. A good review does not praise the patch; it looks for concrete problems with file references and suggested fixes.
                        </p>
                    </Section>

                    <Section id="subagents" title="Subagents" icon="team">
                        <p>
                            Subagents help when work can be split into independent lanes. One can inspect API logic, another can work on UI, and another can review tests. Use them when the write scopes are separate enough to avoid conflicts.
                        </p>
                        <CodeBlock>{"nap \"split this into API, UI, and verification agents with separate file ownership\""}</CodeBlock>
                        <p>
                            Do not use parallel work for tightly coupled edits. If two agents need the same files, keep the work in one thread and move carefully.
                        </p>
                    </Section>

                    <Section id="web-search" title="Web search" icon="search">
                        <p>
                            Use web search for information that may have changed: library APIs, security advisories, framework behavior, deployment guidance, or vendor docs. Use local code first for project-specific questions.
                        </p>
                        <CodeBlock>{"nap \"check the latest Next.js auth docs, then update our middleware safely\""}</CodeBlock>
                    </Section>

                    <Section id="cloud" title="Cloud tasks" icon="cloud">
                        <p>
                            Cloud-style tasks are useful for work that should continue away from your terminal or be attached to a branch. Use them for larger investigations, background refactors, and reviewable diffs.
                        </p>
                        <p>
                            Write cloud tasks like tickets: include scope, branch, expected output, verification command, and definition of done. The result should still be a normal patch a human can review.
                        </p>
                    </Section>

                    <Section id="scripting" title="Scripting" icon="terminal">
                        <p>
                            Use scripting for repeatable tasks such as summarizing failing tests, reviewing generated diffs, producing release notes, or checking a migration. Start with read-only automation before allowing edits.
                        </p>
                        <CodeBlock>{"nap exec \"summarize the failing tests and list likely files to inspect\""}</CodeBlock>
                    </Section>

                    <Section id="mcp" title="MCP" icon="plug">
                        <p>
                            MCP-style integrations connect Nap to extra tools and context such as docs, issue trackers, design systems, databases, or internal services. Add sources only when they help the task.
                        </p>
                        <p>
                            More context is not automatically better. Keep connectors scoped and tell Nap what it may read or change.
                        </p>
                    </Section>

                    <Section id="git" title="Git workflows" icon="git">
                        <p>
                            Nap should fit into ordinary Git habits. Ask it to inspect `git diff`, explain changed files, prepare commit summaries, or review risky changes before push.
                        </p>
                        <CodeBlock>{"git status --short\ngit diff\nnap \"summarize this change and call out any risky files\""}</CodeBlock>
                        <p>
                            Keep unrelated local changes separate. If Nap touches a file with existing edits, review the combined diff carefully before committing.
                        </p>
                    </Section>

                    <Section id="sandbox" title="Sandbox" icon="shield">
                        <p>
                            A sandbox defines where Nap can read, write, and run commands. Use tighter boundaries for exploration and broader permissions only when you understand the risk.
                        </p>
                        <p>
                            A safe default is workspace-write with approval prompts for anything outside the project or anything that needs network access. Full access should be reserved for trusted, deliberate workflows.
                        </p>
                        <CodeBlock>{"nap --sandbox workspace-write --ask-for-approval on-request"}</CodeBlock>
                    </Section>

                    <Section id="approvals" title="Approvals" icon="key">
                        <p>
                            Approvals decide when Nap should pause before acting. Require approval for package installs, migrations, deployment commands, destructive file operations, broad rewrites, and anything that touches credentials or production data.
                        </p>
                        <Callout icon="shield" title="Security default">
                            Move fast on low-risk code. Slow down around auth, payments, secrets, database migrations, file deletion, and external network calls.
                        </Callout>
                    </Section>

                    <Section id="config" title="Config" icon="settings">
                        <p>
                            Project configuration keeps Nap consistent across sessions. Use it for preferred commands, model settings, approval defaults, writable roots, and project-specific expectations.
                        </p>
                        <CodeBlock>{"# nap project notes\n- Run npm run build before handoff\n- Do not edit payment routes without review\n- Keep Supabase migrations reversible when possible"}</CodeBlock>
                    </Section>

                    <Section id="rules" title="Rules" icon="check">
                        <p>
                            Rules are short project instructions that steer behavior. Good rules are specific: avoid global state, do not log secrets, keep API response shapes stable, and update tests when behavior changes.
                        </p>
                        <p>
                            Avoid vague rules such as make it clean. Replace them with concrete constraints Nap can actually follow.
                        </p>
                    </Section>

                    <Section id="security" title="Security" icon="shield">
                        <p>
                            Nap is strongest when it reviews concrete surfaces: auth flows, payment callbacks, file uploads, database policies, API handlers, secret handling, and permission checks.
                        </p>
                        <CodeBlock>{"nap \"audit app/api for auth bypasses, unsafe input handling, and secret exposure\""}</CodeBlock>
                        <p>
                            Ask for actionable output: risk, impact, reproduction path, and the smallest safe fix. Security review should become a patch or a clear decision, not a vague warning.
                        </p>
                    </Section>

                    <Section id="troubleshooting" title="Troubleshooting" icon="wrench">
                        <p>
                            If `nap` is not found, check the global npm install and PATH. If a session gets messy, narrow the task, specify files, paste the failing command, and ask Nap to inspect before editing.
                        </p>
                        <CodeBlock>{"npm list -g nap-cli\nnap --help\nnpm run build"}</CodeBlock>
                        <p>
                            If Nap changes too much, stop and ask for a smaller patch. The best workflow is not maximum autonomy; it is controlled progress with reviewable diffs.
                        </p>
                    </Section>
                </article>
            </main>

            <Footer />
        </div>
    );
}
