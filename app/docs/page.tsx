import Footer from "@/components/footer";
import Navbar from "@/components/navbar";
import Image from "next/image";

export default function DocsPage() {
    return (
        <div className="w-full flex flex-col items-center justify-center gap-10  ">
            <Navbar />
            <div className="w-full px-20">
            <div className="w-full">
            <div className="flex gap-1 text-sm text-[#B8B8B8]">
                <p>Docs</p>
                <p>.</p>
                <p>2nd May, 2026</p>
            </div>
            <h2 className="text-4xl font-medium">Parallel agents and sub agents as swarms in TMUX</h2>
            </div>

            <div className="w-full">
                <Image src="/images/docs.png" alt="Nap CLI Demo" width={1000} height={350} className=" w-full" />
        
            </div>
            </div>
            <Footer />
        </div>
    );
}