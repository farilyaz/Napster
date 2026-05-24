import AppleSpinner from "@/components/appleSpinner";

export default function Loading() {
    return (
        <main className="flex min-h-screen items-center justify-center bg-black px-6 text-white">
            <AppleSpinner label="Loading Nap Code" />
        </main>
    );
}
