import { assetPath } from "@/lib/assets";
import Image from "next/image";
import Link from "next/link";

export default function Benchmarks() {
    return (
        <div className="w-full flex flex-col items-center justify-center gap-10 site-x-padding py-10 ">
            <div className="w-full">
            <div className="flex gap-1 text-sm text-[#B8B8B8]">
                <p>Evals</p>
                <p>.</p>
                <p>2nd May, 2026</p>
            </div>
            <h2 className="text-3xl font-medium mt-3 sm:text-4xl">Secure AI coding CLI benchmarks for anti-slop code</h2>
            </div>

            <div className="grid grid-cols-1 items-center gap-8 w-full lg:grid-cols-3 lg:gap-10">
                <Link href="/benchmarks" className="flex flex-col gap-5">
                    <Image src={assetPath("/images/bench1.webp")} alt="Nap security benchmark preview" width={400} height={300} sizes="(min-width: 1024px) 30vw, calc(100vw - 40px)" className="rounded-lg w-full" />
                </Link>
                <Link href="/benchmarks" className="flex flex-col gap-5">
                    <Image src={assetPath("/images/bench2.webp")} alt="Nap terminal benchmark preview" width={400} height={300} sizes="(min-width: 1024px) 30vw, calc(100vw - 40px)" className="rounded-lg w-full" />
                </Link>
                <div className="flex flex-col gap-5 justify-center items-left p-0 lg:p-10">
                    <h3 className="text-xl font-medium">AI code review evals and industry benchmark scores</h3>
                    <Link href="/benchmarks" className="bg-white text-black px-7 py-2 rounded-full w-max mt-5 hover:bg-gray-200">
                        See Evals
                    </Link>
                </div>
        
            </div>
        </div>
    );
}
