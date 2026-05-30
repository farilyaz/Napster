import CopyInstallButton from "./copyInstallButton";

export default function LowerHero() {
    return (
        <div className="w-full flex flex-col items-center justify-center gap-8 px-5 py-24 text-center lg:py-45 lg:pb-60">
            <h2 className="text-4xl sm:text-5xl lg:text-6xl">Ship Better Software</h2>
            <CopyInstallButton />
        </div>
    );
}
