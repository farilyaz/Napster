import Link from "next/link";

export default function NotFound() {
    return (
        <div className="w-full h-screen flex flex-col items-center justify-center gap-5">
            <h1 className="text-8xl font-bold">404</h1>
            <p className="text-xl text-center">This page went out for coffee <br></br>and never came back!</p>
            <Link href="/" className="px-7 py-2 mt-10 bg-white text-black rounded-full">
                Go Back Home
            </Link>
        </div>
    );
}