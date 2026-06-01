import { assetPath } from "@/lib/assets";
import Image from "next/image";

export default function Trust() {
    const logoClass = "max-h-6 max-w-full object-contain";

    return (
        <div className="w-full flex flex-col items-center justify-center gap-10 px-5 py-20 sm:px-10 lg:gap-15 lg:px-20 lg:py-30">
            <h2 className="">Trusted By Developers & Builders At</h2>
            <div className="w-full grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                <div className="bg-[#111111] flex min-h-24 justify-center items-center rounded-xl px-5 py-8 lg:py-0">
                    <Image src={assetPath("/logos/11.png")} alt="Logo 1" width={100} height={50} className={logoClass} />
                </div>
                <div className="bg-[#111111] flex min-h-24 justify-center items-center py-10 px-3 rounded-xl">
                    <Image src={assetPath("/logos/22.png")} alt="Logo 2" width={100} height={50} className={logoClass} />
                </div>
                <div className="bg-[#111111] flex min-h-24 justify-center items-center py-10 px-3 rounded-xl">
                    <Image src={assetPath("/logos/3.png")} alt="Logo 3" width={100} height={50} className={`${logoClass} max-h-5 invert`} />
                </div>
                <div className="bg-[#111111] flex min-h-24 justify-center items-center py-10 px-3 rounded-xl">
                    <Image src={assetPath("/logos/44.png")} alt="Logo 4" width={100} height={50} className={logoClass} />
                </div>
                <div className="bg-[#111111] flex min-h-24 justify-center items-center py-10 px-3 rounded-xl">
                    <Image src={assetPath("/logos/55.png")} alt="Logo 5" width={100} height={50} className={logoClass} />
                </div>
                
                
            </div>
        </div>
    );
}
