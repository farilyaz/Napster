import Footer from "@/components/footer";
import Navbar from "@/components/navbar";
import Link from "next/link";

export default function Pricing() {
    return (
        <div className="w-full flex flex-col items-center  gap-10">
            <Navbar />
            <div className="text-center w-full px-20">
                <h1 className="text-4xl">Pricing</h1>

                <div className="grid grid-cols-4 gap-5 w-full text-left">
                    <div className="">
                        <h2 className="text-2xl font-medium">Hobby</h2>
                        <h2 className="text-2xl font-medium">Free</h2>
                        <p>Includes:</p>
                        <ul className="list-disc list-inside">
                            <li>1000 API calls per month</li>
                            <li>Community support</li>
                            <li>Access to basic features</li>
                        </ul>
                        <Link href="/signup" className="bg-white text-black px-7 py-2 rounded-full w-max mt-5 ">
                            Get Started
                        </Link>
                    </div>
                    <div className="">
                        <h2 className="text-2xl font-medium">Pro</h2>
                        <h2 className="text-2xl font-medium">$20</h2>
                        <p>Includes:</p>
                        <ul className="list-disc list-inside">
                            <li>10000 API calls per month</li>
                            <li>Priority support</li>
                            <li>Access to advanced features</li>
                        </ul>
                        <Link href="/signup" className="bg-white text-black px-7 py-2 rounded-full w-max mt-5 ">
                            Get Started
                        </Link>
                    </div>
                    <div className="">
                        <h2 className="text-2xl font-medium">Ultra</h2>
                        <h2 className="text-2xl font-medium">$40</h2>
                        <p>Includes:</p>
                        <ul className="list-disc list-inside">
                            <li>100000 API calls per month</li>
                            <li>24/7 dedicated support</li>
                            <li>Access to all features</li>
                        </ul>
                        <Link href="/signup" className="bg-white text-black px-7 py-2 rounded-full w-max mt-5 ">
                            Get Started
                        </Link>
                    </div>
                    <div className="">
                        <h2 className="text-2xl font-medium">Enterprise</h2>
                        <h2 className="text-2xl font-medium">Custom</h2>
                        <p>Includes:</p>
                        <ul className="list-disc list-inside">
                            <li>1000 API calls per month</li>
                            <li>Community support</li>
                            <li>Access to basic features</li>
                        </ul>
                        <Link href="/signup" className="bg-white text-black px-7 py-2 rounded-full w-max mt-5 ">
                            Get Started
                        </Link>
                    </div>


                </div>

            </div>
            <Footer />
        </div>
    );
}