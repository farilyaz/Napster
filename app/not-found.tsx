import Link from "next/link";

export default function NotFound() {
    return (
        <main className="flex min-h-screen items-center justify-center bg-black px-6 text-white">
            <div className="w-full max-w-md">
                <p className="text-sm text-white/45">404 not found</p>
                <h1 className="mt-3 text-3xl font-medium tracking-[-0.04em]">Nap could not find that page.</h1>
                <p className="mt-4 text-sm leading-6 text-[#a8a8a8]">
                    The route does not exist, moved, or was typed a little differently. You can return home while we keep the app state safe.
                </p>
                <div className="mt-7 flex flex-wrap gap-3">
                    <Link href="/" className="rounded-full bg-white px-5 py-2.5 text-sm font-medium text-black transition hover:bg-[#d9d9d9]">
                        Go home
                    </Link>
                    <Link href="/docs" className="rounded-full bg-[#161616] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-[#242424]">
                        Read docs
                    </Link>
                </div>
            </div>
        </main>
    );
}
