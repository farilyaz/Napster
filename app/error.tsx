"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
    useEffect(() => {
        console.error(error);
    }, [error]);

    return (
        <main className="flex min-h-screen items-center justify-center bg-black px-6 text-white">
            <div className="w-full max-w-md">
                <p className="text-sm text-white/45">Something went wrong</p>
                <h1 className="mt-3 text-3xl font-medium tracking-[-0.04em]">Nap hit a rough edge.</h1>
                <p className="mt-4 text-sm leading-6 text-[#a8a8a8]">
                    The page failed to load cleanly. You can retry the render or return home while we keep the app state safe.
                </p>
                <div className="mt-7 flex flex-wrap gap-3">
                    <button type="button" onClick={reset} className="rounded-full bg-white px-5 py-2.5 text-sm font-medium text-black transition hover:bg-[#d9d9d9]">
                        Try again
                    </button>
                    <Link href="/" className="rounded-full bg-[#161616] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-[#242424]">
                        Go home
                    </Link>
                </div>
            </div>
        </main>
    );
}
