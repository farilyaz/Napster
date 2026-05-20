import { assetPath } from "@/lib/assets";
import Image from "next/image";
import Link from "next/link";

export default function Docs() {
    return (
        <div className="w-full flex flex-col items-center justify-center gap-10 py-40 px-20 ">
            <div className="w-full">
            <div className="flex gap-1 text-sm text-[#B8B8B8]">
                <p>Docs</p>
                <p>.</p>
                <p>2nd May, 2026</p>
            </div>
            <Link href="/blogs/parallel-agents" className="inline-block underline-offset-4 hover:underline">
                <h2 className="text-4xl font-medium">Parallel agents and sub agents as swarms in TMUX</h2>
            </Link>
            </div>

            <Link href="/blogs/parallel-agents" className="w-full">
                <Image src={assetPath("/images/docs.png")} alt="Nap CLI Demo" width={1000} height={350} className=" w-full" />
            </Link>
        </div>
    );
}
