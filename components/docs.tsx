import { assetPath } from "@/lib/assets";
import Image from "next/image";
import Link from "next/link";

export default function Docs() {
    return (
        <div className="w-full flex flex-col items-center justify-center gap-10 site-x-padding py-24 lg:py-40 ">
            <div className="w-full">
            <div className="flex gap-1 text-sm text-[#B8B8B8]">
                <p>Blogs</p>
                <p>.</p>
                <p>2nd May, 2026</p>
            </div>
            <Link href="/blogs/parallel-agents" className="inline-block mt-3">
                <h2 className="text-3xl sm:text-4xl">Parallel AI coding agents and subagents as swarms in TMUX</h2>
            </Link>
            </div>

            <Link href="/blogs/parallel-agents" className="w-full">
                <Image src={assetPath("/images/blog-main.webp")} alt="Nap CLI Demo" width={1000} height={350} sizes="(min-width: 1024px) calc(100vw - 160px), calc(100vw - 40px)" className="rounded-lg  w-full" />
            </Link>
        </div>
    );
}
