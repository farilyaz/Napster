import Footer from "@/components/footer";
import Navbar from "@/components/navbar"

export default function Research() {
    return (
        <div className="flex flex-col">
            <Navbar />
        <div className="w-full flex flex-col items-center justify-center gap-10 py-40 px-20">
            <h1 className="text-6xl font-bold">Research</h1>
            <p className="text-xl text-center">Discover the latest research and advancements in AI and machine learning, powered by Nap's cutting-edge technology.</p>
            <button className="font-mono px-7 py-2 text-sm bg-white text-black font-medium rounded-full mt-5 ">
                Explore Research
            </button>
        </div>
        <Footer />
        </div>
    );
}