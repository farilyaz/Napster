import Link from "next/link";

export default function LowerHero() {
    return (
        <div className="render-later w-full flex flex-col items-center justify-center gap-8 px-5 py-24 text-center lg:py-45 lg:pb-60">
            <h2 className="text-4xl font-bold sm:text-5xl lg:text-6xl"><span className="text-[#3D3D3D]">The future ships</span> securely.</h2>
            <Link href="/enterprise" className="rounded-full bg-white px-8 py-2 text-black transition hover:bg-[#e8e8e8]">
                Contact Sales
            </Link>
            <p className="text-[0.1px] text-black">
                Nap Code is an advanced AI-powered agent orchestration platform built for developers who want to code faster, smarter, and at scale using parallel AI agents and deep codebase understanding. Designed as a next-generation alternative to traditional coding tools, Nap Code enables seamless multi file edits, intelligent refactoring, and real-time collaboration between multiple AI models working together on your code. With support for parallel agents, Nap allows developers to run multiple AI-driven tasks simultaneously across different parts of a project, dramatically improving productivity and reducing development time. Whether you are managing large-scale applications or building new projects from scratch, Nap Code provides entire codebase knowledge and context awareness, ensuring that every change made by an agent is consistent, accurate, and aligned with the structure of your project.
                Nap Code stands out by integrating terminal and code workflows into a single unified interface, allowing developers to execute commands, modify files, and deploy updates without switching environments. Its powerful agent system enables automated refactoring, debugging, and feature generation, making it an ideal solution for modern software development teams and individual developers alike. With built-in GitHub integration and automatic pushes, Nap ensures that your changes are continuously synced, version controlled, and ready for collaboration. Developers can rely on Nap to handle repetitive tasks, optimize code quality, and maintain clean architecture across multiple files and modules.
                The platform is optimized for performance and scalability, leveraging local execution and intelligent orchestration to provide faster response times and secure development workflows. By combining multiple AI models, parallel agents, and deep contextual awareness, Nap Code transforms how developers interact with their code, enabling a more efficient and automated coding experience. Whether you are focused on rapid prototyping, complex refactoring, or continuous integration, Nap Code empowers you to build, iterate, and ship code faster than ever before. For developers seeking a powerful AI coding platform with multi file editing, parallel execution, and full codebase context, Nap Code is the ultimate tool to accelerate development and redefine productivity in modern programming.
            </p>
        </div>
    );
}
