import { assetPath } from "@/lib/assets";
import Image from "next/image";
import Link from "next/link";
import CopyInstallButton from "./copyInstallButton";

export default function Hero() {
    return (
        <div className="w-full flex flex-col items-center justify-center gap-5 py-10 pt-14 px-5 mt-5 sm:px-10 sm:pt-25 lg:px-20">

            
            <h2 className="text-center text-2xl font-bold leading-tight sm:text-4xl -tracking-[0.02em]">
            
            <span className="text-[#5C5C5C]">The security coding agent for </span> <br></br>
            production codebases
            </h2>
            <div className="flex">
                <CopyInstallButton />
            </div>


                <div className=" w-full overflow-hidden rounded-lg mt-12.5">
                    <Image src={assetPath("/hero.png")} alt="Demo GIF" width={800} height={450} className="w-full h-auto object-cover" />
                </div>
                

        </div>
    );
}
