import { assetPath } from "@/lib/assets";
import Image from "next/image";
import Link from "next/link";

export default function Announcements() {
    return (
        <div className="w-full flex flex-col items-center justify-center px-20 ">
            <div className="w-full">
                <div className="flex text-[#B8B8B8] gap-1 text-sm mb-2">
                    <p>Security</p>
                    <p>.</p>
                    <p>28th April, 2026</p>
                </div>
                <Link href={"/"} className="text-left text-4xl w-3/4 mb-10 underline-offset-4 hover:underline">State-of-the-Art coding agent engineered for the Production codebases</Link>
            </div>
            <div className="flex w-full gap-6 mt-5">
                <Link href={"/"} className="w-3/4">
                    <Image src={assetPath("/images/a1.png")} alt="Nap CLI Demo" width={720} height={450} className=" w-full" />
                </Link>
                <div className="w-1/4">
                    <Link href="/blogs/advanced-graphic-memory" className="block underline-offset-4 hover:underline">
                        <Image src={assetPath("/images/a2.png")} alt="Nap CLI Demo" width={250} height={250} className=" w-full" />
                        <h3 className="text-2xl mt-4">Advanced graphic memory and understanding for agents</h3>
                        <p className="text-sm text-[#B8B8B8] mt-4 mb-10">12th February, 2026</p>
                    </Link>
                    <Link href="/blogs/advanced-graphic-memory" className="px-7 py-2 bg-white text-black rounded-2xl underline-offset-4 hover:bg-gray-200 hover:underline">
                        Learn More
                    </Link>
                </div>
            </div>
        </div>
    );
}
