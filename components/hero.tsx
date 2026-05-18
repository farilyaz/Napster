import Image from "next/image";
import Link from "next/link";

export default function Hero(){
    return (
        <div className="w-full flex flex-col items-left justify-center gap-5 py-10 pt-20 px-20 mt-5">

            <Link href="/blog/nap-code-launch" className="text-sm text-[#B8B8B8]">
                See whats new in v0.0.28
                <Image src="/icons/arrow.png" alt="Arrow Right Icon" width={12} height={12} className="inline-block ml-2" />
            </Link>
            <h2 className="text-3xl font-medium w-1/2">Designed to ship production codebases at insanely high speed</h2>
            <div className="flex w-full">
                <button className="font-mono px-7 py-2 text-sm bg-white text-black font-medium rounded-full mt-5 ">
                    npm i -g nap-cli
                    <Image src="/icons/copy.png" alt="Copy" width={15} height={15} className="inline-block ml-5 rotate-270" />
                </button>
            </div>


            <div className="flex gap-10">
            <Image src="/images/hero.png" alt="Nap CLI Demo" width={1200} height={800} className="w-3/4 mt-10 border" />
            <div className="flex flex-col justify-center items-center w-1/4">
                <h3 className="text-xl">Features designed to handle security and reliability</h3>
                <Link href="/features" className="text-[#B8B8B8] mt-5 inline-block w-full text-left ">
                    Check out features
                    <Image src="/icons/arrow.png" alt="Arrow Right Icon" width={12} height={12} className="inline-block ml-2" />
                </Link>
            </div>
            </div>

        </div>
    );
}
