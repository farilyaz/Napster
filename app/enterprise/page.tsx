import Footer from "@/components/footer";
import Navbar from "@/components/navbar";

export default function Enterprise() {
    return (
        <div className="flex min-h-screen flex-col bg-black text-white">
            <Navbar />
            <main className="flex-1" />
            <Footer />
        </div>
    );
}
