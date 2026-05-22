import CopyInstallButton from "./copyInstallButton";

export default function LowerHero() {
    return (
        <div className="w-full flex flex-col items-center justify-center gap-8 py-35">
            <h2 className="text-6xl">Ship Better Software.</h2>
            <CopyInstallButton />
        </div>
    );
}
