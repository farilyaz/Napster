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
                    "This release also treats the repository as a living system instead of a folder of isolated files. A change in a login page may depend on a callback route, a database profile row, a dashboard redirect, and a deployment variable. Nap is being shaped to keep those relationships visible so the developer can review the whole behavior, not just the line that changed.",
                    "For teams, that means a stronger handoff. The agent should not simply say that it made an update. It should explain which files changed, which assumptions were preserved, which commands were run, and which checks remain manual. That is the kind of output that can become a commit, a pull request note, or a teammate handoff without being rewritten from scratch.",
                ],
            },
            {
                heading: "Faster review loops without rushing the dangerous parts",
                body: [
                    "Speed matters, but only when it preserves reviewability. In v0.0.28, Nap leans harder into small patches and clear handoffs. A good Nap session should end with changed files, verification commands, and residual risks. If something could not be tested locally, Nap should say that plainly so the next human step is obvious.",
                    "This matters most in the parts of the stack where a small mistake is expensive: authentication, API handlers, payment verification, database access, organization roles, and user-controlled input. Nap is designed to treat these as high-friction areas. The point is not to block progress. The point is to make the dangerous work visible enough that you can move quickly with confidence.",
                    "The release also improves the shape of review prompts. Asking Nap to review a diff should produce findings first, not a generic compliment. The output should focus on behavior, regressions, missing tests, and security assumptions. When there are no findings, the agent should say so and name the checks it did not run.",
                    "The most useful review loop is usually narrow: inspect the area, identify likely risk, patch only what is needed, and run the closest available verification. Nap should avoid broad rewrites unless the task truly calls for them. Smaller diffs are not less ambitious; they are more deployable.",
                    "That approach also helps teams trust AI-assisted work. A reviewer can understand a focused patch quickly, ask a better follow-up question, and decide whether the result belongs in production. The agent becomes faster because the process around the agent is calmer.",
                ],
            },
            {
                heading: "Clearer CLI ergonomics",
                body: [
                    "The best CLI tools disappear into muscle memory. Nap is moving in that direction by making common workflows easier to express: inspect this folder, explain this error, patch this component only, review this diff, run this command, summarize what changed. The interface is intentionally terminal-first because the terminal already sits near Git, package scripts, framework commands, and local logs.",
                    "That does not mean the user should become passive. Nap works best when the developer names constraints. For example: do not change auth, only edit the pricing page, run npm run build, show table assumptions before touching Supabase. These constraints make the output better because they convert a vague request into a bounded engineering task.",
                    "v0.0.28 is a step toward a coding assistant that feels less like a novelty and more like a teammate who knows when to move fast, when to pause, and when to hand work back in a form that can actually be reviewed.",
                    "The CLI is also where intent can stay precise. You can point Nap at a failing command, a single component, a migration, a stack trace, or a diff. That precision matters because coding assistance becomes dramatically better when the agent can connect the request to the exact local evidence sitting in the terminal.",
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
                    "This matters because visual polish is often relational. A card might be fine alone but wrong next to the sidebar. A heading might be readable but too loud for the page rhythm. A button might work but feel disconnected from the rest of the product. Visual memory gives the agent a way to reason about those relationships instead of guessing from class names alone.",
                ],
            },
            {
                heading: "Screenshots as engineering input",
                body: [
                    "Screenshots are especially useful when the implementation target is a known interface. A dashboard inspired by Cursor, a docs page inspired by OpenAI, or a pricing table with a specific toggle behavior all involve spatial relationships. Text can describe those relationships, but images reveal them instantly.",
                    "A good visual workflow still needs boundaries. Tell Nap what to match exactly and what to adapt. For example, you might ask for a fixed left dashboard sidebar, GitHub-style usage squares, and no gradients, while still keeping Nap's own logo, colors, and content. That produces a page inspired by a reference without cloning it blindly.",
                    "Visual review also helps prevent overcorrection. If only the right-hand docs rail is too loud, the agent should not redesign the whole docs page. It should adjust the active text, add a thin progress rail, and preserve the rest of the layout. Images help isolate that kind of change.",
                    "A screenshot can also reveal implementation bugs that do not appear in TypeScript. Overflow, broken crop ratios, weak contrast, inconsistent icon scale, and awkward mobile stacking are visual problems first. Treating screenshots as engineering input gives the agent one more source of truth before it edits code.",
                    "The strongest prompts combine image evidence with constraints. Instead of asking for a better page, ask for a tighter crop, less padding, smaller headings, no gradients, or a more professional sidebar. The image gives the agent context; the constraints keep the patch from drifting.",
                ],
            },
            {
                heading: "Better UI review loops",
                body: [
                    "A strong UI review loop has three steps: compare the current screen to the intended behavior, name the mismatches, and patch the smallest set of styles or components. Nap should avoid generic visual filler. It should reason about alignment, density, hierarchy, interaction states, and whether the page still feels like the same product after the change.",
                    "This is why visual memory belongs next to code review. A frontend bug is not always a broken function. Sometimes the bug is a page that technically works but feels untrustworthy because spacing is off, cards are inconsistent, or active states are too heavy. Nap should be able to recognize those issues and turn them into precise implementation tasks.",
                    "The long-term direction is an agent that can move between screenshot, component tree, CSS classes, and build output without losing the design intent. That is how visual context becomes engineering leverage rather than decoration.",
                    "When this loop works, the developer does not need to translate every design complaint into Tailwind by hand. They can describe the visual outcome, let Nap inspect the component, and still keep control by reviewing the exact diff. That is the difference between AI-generated UI slop and a useful frontend collaborator.",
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
        image: assetPath("/images/tmux-swarm.png"),
        href: "/blogs/parallel-agents",
        sections: [
            {
                heading: "Parallelism only helps when ownership is clear",
                body: [
                    "Parallel agents are tempting because software work often feels blocked by time. One agent could inspect the API, another could build the UI, another could write tests, and another could review the diff. In the right task, that structure works beautifully. In the wrong task, it creates merge conflicts, duplicated reasoning, and patches that fight each other.",
                    "The difference is ownership. Each agent needs a lane that can be completed without stepping on the others. A UI worker can own a dashboard component. An API worker can own a route handler. A review worker can inspect the diff without editing files. If two agents need the same file, the task is probably too coupled to split safely.",
                    "TMUX-style workflows make this visible because each lane can have its own terminal, context, and command history. The human operator becomes the coordinator: assigning scopes, watching for overlap, and integrating the final result into one coherent diff.",
                    "The real advantage is not simply that more work happens at once. It is that different kinds of work stop competing for the same mental space. Investigation can continue while implementation happens. Review can start as soon as a patch exists. Documentation can be prepared while tests run. The system becomes faster because the lanes are explicit.",
                    "Clear ownership also makes failure easier to recover from. If the reviewer lane finds a problem, the worker lane can patch it without disturbing the explorer lane. If the explorer discovers the original assumption was wrong, the coordinator can pause the implementation lane before too much code changes.",
                ],
            },
            {
                heading: "A practical swarm pattern",
                body: [
                    "A useful pattern is explorer, worker, reviewer. The explorer reads the codebase and answers a specific question. The worker makes a bounded patch. The reviewer checks the result for bugs, regressions, and missing verification. These roles can run in parallel when they do not block each other.",
                    "For example, imagine a dashboard billing change. One lane can inspect Supabase table assumptions. Another can update the billing tab UI using only existing props. A third can prepare a review checklist for payment verification. The key is that only one lane owns the files that will actually change, or each lane owns a clearly separate file set.",
                    "The final integration step should be done carefully. Parallel work is not complete just because each lane says it is done. The combined diff still needs to build, behave consistently, and make sense as one product change.",
                    "TMUX makes this pattern feel concrete. Each pane can hold a role, a command history, and a narrow context. The coordinator can keep one pane for Git status and build output, one pane for the implementation worker, one pane for review notes, and one pane for logs or documentation. That layout reduces context switching without hiding what each agent is doing.",
                    "The safest swarm is still boring in the best way: one clear owner for each changed file, one shared verification command, and one final human pass over the combined diff.",
                ],
                image: {
                    src: assetPath("/images/tmux-swarm.png"),
                    alt: "TMUX panes coordinating explorer, worker, and reviewer agent lanes",
                    caption: "A TMUX-style swarm keeps investigation, implementation, review, and verification visible as separate lanes.",
                },
            },
            {
                heading: "When not to split",
                body: [
                    "Do not split a task when the problem is conceptual rather than mechanical. If nobody understands the auth flow, launching three editing agents will not help. Start with one investigation. Build a shared understanding. Then decide whether implementation can be divided.",
                    "Do not split tasks that all edit the same component, migration, or API route. The merge cost will erase the speed benefit. One careful session is better than multiple agents rewriting the same logic with different assumptions.",
                    "Parallelism is a power tool. Nap should use it when the structure is obvious and avoid it when the work needs a single thread of judgment. The goal is not more agents. The goal is more controlled progress.",
                    "A good rule is to split by ownership, not by excitement. If a task cannot be described as independent lanes with independent files or independent responsibilities, it probably should stay single-threaded. The cost of reconciling conflicting agent output can be higher than the time saved.",
                    "Some work also needs taste, sequencing, or judgment more than throughput. Product positioning, security architecture, schema design, and payment flows often benefit from one careful line of reasoning before implementation is parallelized.",
                ],
            },
            {
                heading: "How Nap should coordinate the final merge",
                body: [
                    "The final merge is where swarms either become useful or chaotic. Nap should gather the changed files, identify which lane touched each area, run the agreed verification command, and summarize the result as one product change rather than three disconnected efforts.",
                    "If the combined diff reveals overlap, the coordinator should slow down. Conflicts in a generated diff are not just Git problems; they are signs that ownership was unclear. The fix may be to collapse the work back into one lane, reassign scopes, or ask a reviewer to decide which approach survives.",
                    "A successful swarm ends with a boring handoff: what changed, why it changed, how it was checked, and what remains risky. The more parallel the work becomes, the more important that final handoff is.",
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
        pdfHref: "/r1.pdf",
        sections: [
            {
                heading: "Why orchestration changes the risk model",
                body: [
                    "Agentic coding systems do more than generate snippets. They inspect repositories, reason over multiple files, run commands, modify configuration, and sometimes connect to payment, authentication, or database infrastructure. That orchestration is powerful, but it also expands the surface area where mistakes can become security problems.",
                    "The central risk is misplaced authority. If an agent treats every file and every command as equally safe, it may make broad changes in areas where a human reviewer would normally slow down. Auth callbacks, API routes, migrations, environment handling, role checks, billing verification, and dependency updates all need a higher-friction review path.",
                    "A second shift is that orchestration makes code generation stateful. The agent is not only answering a prompt; it is carrying assumptions from file inspection into edits, terminal output, dependency behavior, and final review. If an early assumption is wrong, later steps can compound that mistake across the repository.",
                ],
            },
            {
                heading: "Common vulnerability patterns",
                body: [
                    "The most common failures come from incomplete context. An agent might fix a UI path while missing a server-side permission check, add a payment flow without verifying webhook signatures, or adjust database records without understanding row-level security policies. These issues rarely look dramatic in a diff, which is why they are easy to miss.",
                    "Another pattern is over-broad editing. When a coding agent rewrites more than the task requires, it can introduce regressions outside the reviewed area. Small, bounded patches are easier to reason about and easier to verify. In security-sensitive workflows, reviewability is a safety feature.",
                    "Credential handling is another fragile area. A coding agent may see environment variable names, example keys, callback URLs, local configuration, and deployment assumptions in the same task. The safe behavior is to preserve secrets, avoid printing sensitive values, and describe missing configuration without inventing production credentials.",
                ],
            },
            {
                heading: "Review boundaries for high-risk files",
                body: [
                    "A secure orchestration workflow should classify files by blast radius. UI copy, static content, and layout changes can often move quickly. Authentication handlers, payment verification endpoints, organization membership logic, database migrations, and policy definitions should require a more deliberate path.",
                    "This does not mean the agent should refuse to work on important systems. It means the agent should explain the boundary before editing. Which user is allowed to perform the action? Which database row is trusted? Which server verifies the payment? Which code path denies access? Those questions turn a vague patch into a reviewable security change.",
                    "Nap's preferred workflow is inspect, plan, patch, verify, and summarize. The agent should inspect relevant files first, propose a small change, apply the patch, run the strongest local check available, and clearly state any manual checks that still remain.",
                ],
            },
            {
                heading: "Failure modes in automated command execution",
                body: [
                    "Terminal access is useful because it lets an agent run tests, inspect logs, search code, and verify behavior. It also creates risk when commands mutate files, install packages, write migrations, or touch deployment state without a clear reason.",
                    "Safe command execution should be boring and explicit. Read operations should come first. Mutating commands should match the task. Destructive commands should require human approval. When a command fails, the agent should preserve the output and reason from it instead of hiding the failure behind a generic summary.",
                    "The strongest agentic workflows treat the terminal as evidence, not decoration. Build output, lint results, failing tests, and database errors should shape the final answer. If the command was not run, the report should say that plainly.",
                ],
            },
            {
                heading: "Safer orchestration practices",
                body: [
                    "A safer coding agent should inspect before editing, name risky files, keep patches narrow, and run verification commands when possible. It should also clearly report what it could not test. For example, if Razorpay keys, Supabase policies, or production-only callbacks are unavailable locally, the final summary should say so instead of pretending the flow was fully verified.",
                    "Nap is designed around that discipline: terminal-first work, explicit constraints, small patches, and security-aware review. The goal is not to stop automation. The goal is to make automation legible enough that developers can ship faster without losing control of the codebase.",
                    "The practical outcome is controlled acceleration. Low-risk work should feel fast, while high-risk work should surface assumptions early. That balance is what keeps AI orchestration from becoming an opaque rewrite machine.",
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
        pdfHref: "/r2.pdf",
        sections: [
            {
                heading: "Why embedded coding needs a different orchestration model",
                body: [
                    "Machine, embedded, and IoT development is different from ordinary application work because software behavior is tightly connected to hardware constraints. Memory limits, timing requirements, power usage, sensor noise, communication protocols, and deployment environments all shape whether a change is safe.",
                    "A general coding agent can write plausible C, Python, Rust, or firmware-adjacent code, but plausible is not enough. Embedded systems often fail at the boundary between code and device behavior: missed timing windows, unsafe retries, blocking calls in critical paths, incorrect units, or assumptions about hardware state.",
                    "AI orchestration for this domain needs to preserve the link between code, hardware intent, build configuration, and verification steps. The agent should not only produce code; it should explain how that code interacts with interrupts, buses, firmware loops, device state, and operational constraints.",
                ],
            },
            {
                heading: "Context that matters for machines and devices",
                body: [
                    "Effective orchestration starts by collecting the right context. Board type, chip family, available memory, clock behavior, sensor protocol, serial output, compiler flags, and deployment target can matter as much as the source file being edited.",
                    "In IoT systems, network behavior adds another layer. A change may need to consider MQTT topics, retry logic, intermittent connectivity, TLS configuration, device identity, update strategy, and how failures are reported back to the cloud.",
                    "Nap should therefore treat embedded work as a multi-surface task. The relevant context may live in source files, configuration files, logs, datasheet excerpts, test scripts, and deployment instructions. Losing any of those pieces can turn a correct-looking patch into unreliable device behavior.",
                ],
            },
            {
                heading: "Reducing trial-and-error with tighter feedback loops",
                body: [
                    "Embedded debugging is often slow because every change may require compiling, flashing, running, observing logs, and repeating. AI orchestration can reduce that loop by planning smaller edits, predicting likely failure points, and organizing checks before the developer touches the device.",
                    "A useful workflow asks the agent to inspect build scripts, identify the narrowest file to change, preserve hardware assumptions, and produce a verification checklist. If device access is unavailable, the agent should still name the manual checks clearly: serial logs to inspect, sensor values to validate, timing behavior to watch, and rollback conditions.",
                    "For machine-control and firmware-like systems, the most valuable output is not always more code. Sometimes it is a safer diagnostic path, a clearer state machine, a better logging point, or a test harness that catches a regression before it reaches hardware.",
                ],
            },
            {
                heading: "Safety boundaries for automation",
                body: [
                    "Automation should be conservative around hardware-facing code. A command that is harmless in a web app can be risky when it writes firmware, changes actuator behavior, modifies calibration constants, or updates device identity.",
                    "Nap's orchestration model should distinguish between read-only investigation, local code edits, build verification, and physical deployment. The agent can help prepare and verify work, but flashing devices, changing production configuration, or modifying safety-critical logic should remain explicit human-controlled steps.",
                    "This boundary is especially important for industrial, medical, automotive, robotics, and home automation contexts where code can affect physical environments. The agent should make uncertainty visible rather than smoothing it over.",
                ],
            },
            {
                heading: "A practical direction for Nap CLI",
                body: [
                    "Nap can make embedded and IoT coding more efficient by becoming disciplined about context and verification. It should ask for hardware assumptions when they are missing, keep patches small, explain risk, and produce checklists that map software changes to real device behavior.",
                    "The strongest version of this workflow is collaborative. The developer provides device facts, logs, and constraints. Nap organizes the code path, proposes careful edits, and explains how to test them. Together, that reduces wasted flashing cycles and avoids broad rewrites that are difficult to trust.",
                    "The research direction is not to make hardware development fully autonomous. It is to make every step clearer: what changed, why it changed, what hardware assumption it depends on, and how the developer should verify it before deployment.",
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
