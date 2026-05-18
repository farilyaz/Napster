import Image from "next/image";

export default function LowerHero() {
    return (
        <div className="w-full flex flex-col items-center justify-center gap-10 py-30">
            <h2 className="text-6xl">Try Nap Now.</h2>
            <button className="font-mono px-7 py-2 text-sm bg-white text-black font-medium rounded-full mt-5 ">
                npm i -g nap-cli
                <Image src="/icons/copy.png" alt="Copy" width={15} height={15} className="inline-block ml-5 rotate-270" />
            </button>

        </div>
    );
}
