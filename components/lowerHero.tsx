import CopyInstallButton from "./copyInstallButton";

export default function LowerHero() {
    return (
        <div className="w-full flex flex-col items-center justify-center gap-10 py-30">
            <h2 className="text-6xl">Try Nap Now.</h2>
            <CopyInstallButton />
        </div>
    );
}
