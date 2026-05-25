import { assetPath } from "@/lib/assets";
import Image from "next/image";
import Link from "next/link";

export default function Benchmarks() {
    return (
        <div className="w-full flex flex-col items-center justify-center gap-10 py-10 px-20 ">
            <div className="w-full">
            <div className="flex gap-1 text-sm text-[#B8B8B8]">
                <p>Evals</p>
                <p>.</p>
                <p>2nd May, 2026</p>
            </div>
            <h2 className="text-4xl font-medium mt-3">Nap remains SOTA on the industry benchmarks</h2>
            </div>

            <div className="grid grid-cols-3 items-center gap-10 w-full">
                <Link href="/benchmarks" className="flex flex-col gap-5 col-span-2">
                    <Image src={assetPath("/images/bench.png")} alt="Nap CLI Demo" width={400} height={250} className=" w-full h-auto" />
                </Link>
                <div className="flex flex-col gap-5 justify-center items-left p-10">
                    <h3 className="text-xl font-medium">Evals and industry benchmarks score</h3>
                    <Link href="/benchmarks" className="bg-white text-black px-7 py-2 rounded-full w-max mt-5 hover:bg-gray-200">
                        See Evals
                    </Link>
                </div>
        
            </div>
        </div>
    );
}
