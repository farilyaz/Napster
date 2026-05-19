import Footer from "@/components/footer";
import Navbar from "@/components/navbar";
import Trust from "@/components/trust";
import Link from "next/dist/client/link";
import Image from "next/image";

export default function Enterprise() {
    return (
        <div className="flex min-h-screen flex-col bg-black text-white">
            <Navbar />
            <div className="flex flex-col px-20 py-20">
                <div className="flex">
                    <div className="w-2/3">
                    <Image src="/images/enterprise.png" alt="Nap Enterprise" width={600} height={200} className="rounded-lg border" />
                    <h1 className="text-3xl font-medium ">Develop Software That Scales</h1>
                    </div>
                    <div className="w-1/3 flex flex-col gap-3 justify-center items-start">
                        <h2 className="text-3xl">Contact our sales team</h2>
                        <div className="gap-3 flex ">
                        <Link href="/contact" className="px-4 py-1 flex justify-between items-center gap-2 rounded-full bg-white text-black">Contact<Image src="/icons/right.png" alt="Contact" width={15} height={15} className="h-5 w-auto"/></Link>
                        <Link href="/docs" className="px-4 py-1 rounded-full bg-[#242424] text-white">Read Docs</Link>
                        </div>
                    </div>
                </div>
                <Trust />
            </div>
            <Footer />
        </div>
    );
}
