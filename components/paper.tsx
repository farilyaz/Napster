import Image from "next/image";
import Link from "next/link";

export default function Paper() {
    return (
        <div className="w-full flex flex-col items-center justify-center gap-10 py-40 px-20 ">
            <div className="w-full ">
            <div className="flex gap-1 text-sm text-[#B8B8B8]">
                <p>Research</p>
                <p>.</p>
                <p>2nd May, 2026</p>
            </div>
            <h2 className="text-4xl font-medium mt-3">Orchestration systems designed for harness and optimisation</h2>
            </div>

            <div className="grid grid-cols-3 gap-10 w-full">
                <Link href="/research/orchestration-systems" className="flex flex-col gap-5">
                    <Image src="/images/r1.png" alt="Nap CLI Demo" width={400} height={250} className=" w-full" />
                    <h3 className="text-xl font-medium">Orchestration systems designed for harness and optimisation</h3>
                    <p className="text-[#B8B8B8]">12th February, 2026</p>
                </Link>
                <Link href="/research/advanced-graphic-memory" className="flex flex-col gap-5">
                    <Image src="/images/r2.png" alt="Nap CLI Demo" width={400} height={250} className=" w-full" />
                    <h3 className="text-xl font-medium">Advanced graphic memory and understanding for agents</h3>
                    <p className="text-[#B8B8B8]">12th February, 2026</p>
                </Link>
                <div className="flex flex-col gap-5 justify-center items-left p-10">
                    <h3 className="text-xl font-medium">Published research and developments</h3>
                    <Link href="/research" className="bg-white text-black px-7 py-2 rounded-full w-max mt-5 hover:bg-gray-200 ">
                        Read research
                    </Link>
                </div>
        
            </div>
        </div>
    );
}
