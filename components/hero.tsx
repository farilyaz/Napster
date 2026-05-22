import { assetPath } from "@/lib/assets";
import Image from "next/image";
import Link from "next/link";
import CopyInstallButton from "./copyInstallButton";

export default function Hero() {
    return (
        <div className="w-full flex flex-col items-left justify-center gap-5 py-10 pt-20 px-20 mt-5">

            <Link href="/releases/nap-security" className="text-sm text-[#B8B8B8] flex hover:gap-1 transition-all items-center hover:text-white">
                See whats new in v0.0.28
                <Image src={assetPath("/icons/arrow-right.png")} alt="Arrow Right Icon" width={14} height={14} className="inline-block ml-2 opacity-80 invert group-hover:opacity-100" />
            </Link>
            <h2 className="text-3xl font-medium w-1/2">Designed to ship production codebases at insanely high speed</h2>
            <div className="flex w-full">
                <CopyInstallButton />
            </div>


            <div className="flex gap-10">
                <div className=" w-full overflow-hidden rounded-lg mt-10">
                    <video
                        className="pointer-events-none h-full w-full"
                        autoPlay
                        muted
                        loop
                        playsInline
                        preload="none"
                        aria-hidden="true"
                        disablePictureInPicture
                    >
                        <source src="/demo.mp4" type="video/mp4" />
                    </video>
                </div>
                
            </div>

        </div>
    );
}
