import { contentPages } from "@/lib/content-pages";
import Image from "next/image";
import Link from "next/link";

const firstPaper = contentPages["security-risks"];
const secondPaper = contentPages["embedded-iot"];

export default function Paper() {
    return (
        <div className="w-full flex flex-col items-center justify-center gap-10 px-5 py-24 sm:px-10 lg:px-20 lg:py-40 ">
            <div className="w-full ">
            <div className="flex gap-1 text-sm text-[#B8B8B8]">
                <p>Research</p>
                <p>.</p>
                <p>{firstPaper.date}</p>
            </div>
            <h2 className="text-3xl mt-3 sm:text-4xl">Orchestration systems designed for harness and optimisation</h2>
            </div>

            <div className="grid grid-cols-1 gap-10 w-full sm:grid-cols-2 lg:grid-cols-3">
                <Link href={firstPaper.href} className="flex flex-col gap-5">
                    <Image src={firstPaper.image} alt={firstPaper.title} width={400} height={250} className=" w-full rounded-sm" />
                    <h3 className="text-xl text-[#dcdcdc] hover:text-white">{firstPaper.title}</h3>
                    <p className="text-[#B8B8B8]">{firstPaper.date}</p>
                </Link>
                <Link href={secondPaper.href} className="flex flex-col gap-5">
                    <Image src={secondPaper.image} alt={secondPaper.title} width={400} height={250} className=" w-full rounded-sm" />
                    <h3 className="text-xl text-[#dcdcdc] hover:text-white">{secondPaper.title}</h3>
                    <p className="text-[#B8B8B8]">{secondPaper.date}</p>
                </Link>
                <div className="flex flex-col gap-5 justify-center items-left p-0 sm:col-span-2 lg:col-span-1 lg:p-10">
                    <h3 className="text-xl font-medium">Published research and developments</h3>
                    <Link href="/research" className="group inline-flex items-center text-[#B8B8B8] transition-colors duration-200 ease-out hover:text-white">
                        Read research
                        <Image src={"/icons/arrow-right.png"} alt="Arrow Right Icon" width={14} height={14} className="ml-2 inline-block opacity-80 invert transition-[opacity,transform] duration-300 ease-out group-hover:translate-x-1 group-hover:opacity-100" />
                    </Link>
                </div>
        
            </div>
        </div>
    );
}
