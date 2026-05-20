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
            <h2 className="text-4xl font-medium mt-3">Nap remains State-Of-The-Art on the industry benchmarks</h2>
            </div>

            <div className="grid grid-cols-3 gap-10 w-full">
                <Link href="/research/benchmarks" className="flex flex-col gap-5 underline-offset-4 hover:underline">
                    <Image src={assetPath("/images/evals.png")} alt="Nap CLI Demo" width={330} height={140} className=" w-full" />
                    <h3 className="text-xl font-medium">Nap outperforms everyone on Terminal Bench*</h3>
                    <p className="text-[#B8B8B8]">12th February, 2026</p>
                </Link>
                <Link href="/research/benchmarks" className="flex flex-col gap-5 underline-offset-4 hover:underline">
                    <Image src={assetPath("/images/evals.png")} alt="Nap CLI Demo" width={330} height={140} className=" w-full" />
                    <h3 className="text-xl font-medium">The SOTA execution on SWE bench and SWE bench pro</h3>
                    <p className="text-[#B8B8B8]">12th February, 2026</p>
                </Link>
                <div className="flex flex-col gap-5 justify-center items-left p-10">
                    <h3 className="text-xl font-medium">Evals and industry benchmarks score</h3>
                    <Link href="/research" className="bg-white text-black px-7 py-2 rounded-full w-max mt-5 underline-offset-4 hover:bg-gray-200 hover:underline">
                        Read research
                    </Link>
                </div>
        
            </div>
        </div>
    );
}
