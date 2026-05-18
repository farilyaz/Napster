import Announcements from "@/components/announcements";
import Benchmarks from "@/components/bechmarks";
import Docs from "@/components/docs";
import FAQs from "@/components/faqs";
import Features from "@/components/features";
import Footer from "@/components/footer";
import Hero from "@/components/hero";
import LowerHero from "@/components/lowerHero";
import Navbar from "@/components/navbar";
import Paper from "@/components/paper";
import Reviews from "@/components/reviews";
import Trust from "@/components/trust";
import Image from "next/image";

export default function Home() {
  return (
    <div className="flex flex-col items-center">
      <Navbar />
      <Hero />
      <Trust />
      <Announcements />
      <Paper />
      <Benchmarks />
      <Docs />
      <FAQs />
      <LowerHero />
      <Footer />

    </div>
    
  );
}
