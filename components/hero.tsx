import { assetPath } from "@/lib/assets";
import Image from "next/image";
import Link from "next/link";
import CopyInstallButton from "./copyInstallButton";

export default function Hero() {
    return (
        <div className="w-full flex flex-col items-left justify-center gap-5 py-10 pt-14 px-5 mt-5 sm:px-10 sm:pt-20 lg:px-20">

            <Link href="/blogs/nap-security" className="group flex items-center text-sm text-[#B8B8B8] transition-colors duration-200 ease-out hover:text-white">
                See whats new in v0.0.28
                <Image src={assetPath("/icons/arrow-right.png")} alt="Arrow Right Icon" width={14} height={14} className="ml-2 inline-block opacity-70 invert transition-[opacity,transform] duration-300 ease-out group-hover:translate-x-1 group-hover:opacity-100" />
            </Link>
            <h2 className="w-full text-2xl font-medium leading-tight sm:text-3xl lg:w-1/2">Secure AI coding for production codebases at insanely high speed</h2>
            <div className="flex w-full">
                <CopyInstallButton />
            </div>


            <div className="flex gap-10">
                <div className=" w-full overflow-hidden rounded-lg mt-10">
                    <Image src={assetPath("/images/hero.webp")} alt="Demo GIF" width={800} height={450} className="w-full h-auto object-cover" />
                </div>
                
            </div>

        </div>
    );
}
