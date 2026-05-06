import Image from "next/image";

export default function Trust() {
    return (
        <div className="flex flex-col items-center justify-center gap-10 my-25">
            <h2 className="text-lg font-semibold text-[#424242]">Trusted by Developers Worldwide</h2>
            <Image src="/trust.png" alt="trusted by" width={400} height={100} className="w-auto h-35 object-contain invert grayscale-100 brightness-120 contrast-120" />
        </div>
    );
}