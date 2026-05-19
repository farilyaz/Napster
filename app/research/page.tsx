import Footer from "@/components/footer";
import Navbar from "@/components/navbar"
import Image from "next/image";
import Link from "next/link";

export default function Research() {
    return (
        <div className="flex flex-col">
            <Navbar />
        <div className="w-full flex flex-col items-center justify-center gap-10 py-20  px-20">
            <h1 className="text-4xl font-medium text-left w-full pb-15">Research</h1>

            <div className="flex flex-col gap-7 w-full text-left">
                <p className="text-sm text-[#B8B8B8]">2nd May, 2026</p>
                <h2 className="text-3xl">Nap remains State-Of-The-Art on the industry benchmarks</h2>
                <div className="flex gap-5 ">
                    <Image src="/images/evals.png" alt="Nap Research 1" width={350} height={165} className="rounded-lg border" />
                    <div className="flex flex-col gap-3">
                        <h2 className="text-xl">Advanced graphic memory and understanding for agents</h2>
                        <p className="text-[#B8B8B8] text-sm">12th February, 2026</p>

                        <Link href="/" className="text-sm mt-10 text-[#B8B8B8] hover:text-white flex gap-2 items-center">Read research paper
                        <Image src="/icons/arrow.png" alt="Nap Research 2" width={10} height={10} className="h-4 w-auto" />
                        </Link>

                    </div>
                </div>
            </div>
        </div>
        <Footer />
        </div>
    );
}