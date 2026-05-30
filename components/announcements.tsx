import { assetPath } from "@/lib/assets";
import Image from "next/image";
import Link from "next/link";

export default function Announcements() {
    return (
        <div className="w-full flex flex-col items-center justify-center px-5 sm:px-10 lg:px-20 ">
            <div className="w-full">
                <div className="flex text-[#B8B8B8] gap-1 text-sm mb-2">
                    <p>Security</p>
                    <p>.</p>
                    <p>28th April, 2026</p>
                </div>
                <h2 className="text-left text-3xl mb-5 sm:text-4xl">State of the Art coding agent engineered for the Production codebases</h2>
            </div>
            <div className="flex w-full flex-col gap-6 mt-5 lg:flex-row">
                <Link href={"/blogs/nap-security"} className="w-full lg:w-3/4">
                    <video
                        src={assetPath("/videos/security.mp4")}
                        className="aspect-[16/10] w-full object-cover"
                        autoPlay
                        loop
                        muted
                        playsInline
                        preload="auto"
                        aria-label="Nap Security demo"
                    />
                </Link>
                <div className="w-full lg:w-1/4">
                    <Link href="/blogs/advanced-graphic-memory" className="block">
                        <Image src={assetPath("/images/a2.webp")} alt="Nap CLI Demo" width={250} height={250} className=" w-full" />
                        <h3 className="text-2xl mt-4 text-[#dcdcdc] hover:text-white">Advanced graphic memory and understanding for agents</h3>
                        <p className="text-sm text-[#B8B8B8] mt-4 mb-10">12th February, 2026</p>
                    </Link>
                    <Link href="/blogs" className="px-7 py-2 bg-white text-black rounded-2xl hover:bg-gray-200">
                        Learn More
                    </Link>
                </div>
            </div>
        </div>
    );
}
