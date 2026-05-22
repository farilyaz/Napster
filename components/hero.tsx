import { assetPath } from "@/lib/assets";
import Image from "next/image";
import Link from "next/link";
import CopyInstallButton from "./copyInstallButton";

export default function Hero() {
    return (
        <div className="w-full flex flex-col items-left justify-center gap-5 py-10 pt-20 px-20 mt-5">

            <Link href="/blogs/nap-security" className="group flex items-center text-sm text-[#B8B8B8] transition-colors duration-200 ease-out hover:text-white">
                See whats new in v0.0.28
                <Image src={assetPath("/icons/arrow-right.png")} alt="Arrow Right Icon" width={14} height={14} className="ml-2 inline-block opacity-70 invert transition-[opacity,transform] duration-300 ease-out group-hover:translate-x-1 group-hover:opacity-100" />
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
