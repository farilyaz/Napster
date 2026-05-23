export default function Loading() {
    return (
        <main className="flex min-h-screen items-center justify-center bg-black px-6 text-white">
            <div className="w-full max-w-sm">
                <p className="text-sm text-white/55">Loading Nap Code...</p>
                <div className="mt-5 space-y-2">
                    <span className="block h-px w-full animate-pulse bg-white/70" />
                    <span className="block h-px w-2/3 animate-pulse bg-white/35 [animation-delay:120ms]" />
                    <span className="block h-px w-1/3 animate-pulse bg-white/20 [animation-delay:240ms]" />
                </div>
            </div>
        </main>
    );
}
