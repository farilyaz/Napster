import Image from "next/image";
import Link from "next/link";

export default function Navbar() {
    return (
        <nav className="sticky top-0 z-50 w-full h-12 flex items-center justify-between px-20 bg-black">


            <Link href="/" className="text-lg font-bold">
                <Image src="/logo.png" alt="Nap Code Logo" width={20} height={20} className="inline-block" />
            </Link>
            <div className="space-x-7 text-sm">

                <Link href="/research" className="hover:text-gray-400">Research</Link>
                <Link href="/docs" className="hover:text-gray-400">Docs</Link>
                <Link href="/pricing" className="hover:text-gray-400">Pricing</Link>
                <Link href="/enterprise" className="hover:text-gray-400">Enterprise</Link>
                <Link href="/blogs" className="hover:text-gray-400">Blogs</Link>
            </div>

            <div>
                <Link href="/login" className="text-sm px-5 py-1.5 bg-[#1E1E1E] rounded-full">Log in</Link>
            </div>
        </nav>
    );
}
