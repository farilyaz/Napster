import { assetPath } from "@/lib/assets";
import Image from "next/image";
import CopyInstallButton from "./copyInstallButton";

export default function Hero() {
    return (
        <div className="w-full flex flex-col items-center justify-center gap-5 overflow-x-clip py-10 pt-14 site-x-padding mt-5 sm:pt-25">

            
            <h2 className="text-center text-2xl font-bold leading-tight sm:text-4xl -tracking-[0.02em]">
            
            <span className="text-[#5C5C5C]">The security coding agent for </span> <br></br>
            production codebases
            </h2>
            <div className="flex">
                <CopyInstallButton />
            </div>


                <div className="mt-12.5 w-[960px] max-w-none self-start overflow-hidden rounded-lg lg:w-full lg:max-w-full lg:self-auto">
                    <Image src={assetPath("/hero.png")} alt="Demo GIF" width={1147} height={795} className="h-auto w-full object-cover" />
                </div>
                

        </div>
    );
}
