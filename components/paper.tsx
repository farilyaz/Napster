import { contentPages } from "@/lib/content-pages";
import Image from "next/image";
import Link from "next/link";

const firstPaper = contentPages["orchestration-systems"];
const secondPaper = contentPages["research-graphic-memory"];

export default function Paper() {
    return (
        <div className="w-full flex flex-col items-center justify-center gap-10 py-40 px-20 ">
            <div className="w-full ">
            <div className="flex gap-1 text-sm text-[#B8B8B8]">
                <p>Research</p>
                <p>.</p>
                <p>{firstPaper.date}</p>
            </div>
            <h2 className="text-4xl font-medium mt-3">{firstPaper.title}</h2>
            </div>

            <div className="grid grid-cols-3 gap-10 w-full">
                <Link href={firstPaper.href} className="flex flex-col gap-5 underline-offset-4 hover:underline">
                    <Image src={firstPaper.image} alt={firstPaper.title} width={400} height={250} className=" w-full" />
                    <h3 className="text-xl font-medium">{firstPaper.title}</h3>
                    <p className="text-[#B8B8B8]">{firstPaper.date}</p>
                </Link>
                <Link href={secondPaper.href} className="flex flex-col gap-5 underline-offset-4 hover:underline">
                    <Image src={secondPaper.image} alt={secondPaper.title} width={400} height={250} className=" w-full" />
                    <h3 className="text-xl font-medium">{secondPaper.title}</h3>
                    <p className="text-[#B8B8B8]">{secondPaper.date}</p>
                </Link>
                <div className="flex flex-col gap-5 justify-center items-left p-10">
                    <h3 className="text-xl font-medium">Published research and developments</h3>
                    <Link href="/research" className="bg-white text-black px-7 py-2 rounded-full w-max mt-5 underline-offset-4 hover:bg-gray-200 hover:underline ">
                        Read research
                    </Link>
                </div>
        
            </div>
        </div>
    );
}
