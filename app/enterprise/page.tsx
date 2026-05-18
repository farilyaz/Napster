import Footer from "@/components/footer";
import Navbar from "@/components/navbar";
import Link from "next/link";

export default function Enterprise() {
    return (
        <div className="w-full flex flex-col items-center  gap-10">
            <Navbar />
            <div className="text-center w-full px-20">
                <h1 className="text-4xl">Enterprise</h1>

                <div className="grid grid-cols-2 gap-5 w-full text-left">
                    <div className="">
                        <h2 className="text-2xl font-medium">Custom Solutions</h2>
                        <p>Tailored AI solutions designed to meet your specific business needs, ensuring optimal performance and scalability.</p>
                    </div>
                    <div className="">
                        <h2 className="text-2xl font-medium">Dedicated Support</h2>
                        <p>Access to our expert support team 24/7, ensuring that your enterprise runs smoothly and efficiently at all times.</p>
                    </div>
                </div>
                <Link href="/contact" className="bg-white text-black px-7 py-2 rounded-full w-max mt-5 ">
                    Contact Us
                </Link>
            </div>
            <Footer />
        </div>
    );
}