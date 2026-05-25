import { assetPath } from "@/lib/assets";
import Link from "next/link";

export default function Features() {
    return (
        <div className="w-full flex flex-col items-center justify-center gap-10 py-10">
            <h2 className="">Why Enterprises Choose Nap?</h2>
            <div className="flex flex-col items-center gap-10 w-full px-5 sm:px-10 lg:gap-20">
                <div className="flex flex-col items-center gap-4 border w-full lg:flex-row">
                    <div className="px-5 py-5 lg:px-10 lg:py-0">
                        <h2 className="text-2xl py-2">Security Focused Code</h2>
                        <p className="pb-2">Nap&apos;s code generation is designed with security in mind, ensuring that the generated code adheres to best practices and minimizes vulnerabilities.</p>
                        <Link href="/blogs/security-focused-code" className="text-[#d9ad6a]">Read Our Paper</Link>
                    </div>
                    <img src={assetPath("/images/docs.png")} alt="Feature 1" className="w-full p-5 lg:w-2/3" />
                </div>
                <div className="flex flex-col-reverse items-center gap-4 border w-full lg:flex-row">
                    <img src={assetPath("/images/docs.png")} alt="Feature 2" className="w-full p-5 lg:w-2/3" />
                    <div className="px-5 py-5 lg:px-10 lg:py-0">
                        <h2 className="text-2xl py2">Anti Slop & Efficient Code</h2>
                        <p>Nap&apos;s code generation is designed to be efficient and minimize unnecessary code, ensuring that the generated code is both functional and maintainable.</p>
                        <Link href="/benchmarks" className="text-[#d9ad6a]">See Benchmarks</Link>
                    </div>
                </div>
                <div className="flex flex-col items-center gap-4 border w-full lg:flex-row">
                    <div className="px-5 py-5 lg:px-10 lg:py-0">
                        <h2>Easy Integration</h2>
                        <p>Nap is designed to be easily integrated into existing development workflows, minimizing disruption and maximizing productivity.</p>
                    </div>
                    <img src={assetPath("/images/docs.png")} alt="Feature 3" className="w-full p-5 lg:w-2/3" />
                </div>
                <div className="flex flex-col-reverse items-center gap-4 border w-full lg:flex-row">
                    <img src={assetPath("/images/docs.png")} alt="Feature 4" className="w-full p-5 lg:w-2/3" />
                    <div className="px-5 py-5 lg:px-10 lg:py-0">
                        <h2>24/7 Support</h2>
                        <p>Nap provides round-the-clock support to ensure that your development process is never interrupted.</p>
                    </div>
                </div>
            </div>
        </div>
    );
}
