import type { Metadata } from "next";
import FAQ from "@/components/faq";
import Features from "@/components/features";
import Footer from "@/components/footer";
import Hero from "@/components/hero";
import LowHero from "@/components/lowHero";
import Navbar from "@/components/navbar";
import Trust from "@/components/trust";

export const metadata: Metadata = {
  title: "Napster CLI | AI CLI Tool for Coding and Automation",
  description:
    "Napster CLI is an AI CLI tool for developers to plan, execute, debug, and automate coding workflows directly from the terminal.",
};

export default function Home() {
  return (
    <div className="flex flex-col items-center justify-center ">
      {/* seo play */}
      <h1 className="sr-only">Napster CLI is an AI CLI tool for coding automation in the terminal</h1>
      <Navbar />
      <Hero />
      <Features />
      <Trust />
      <FAQ />
      <LowHero />
      <Footer />
    </div>
  );
}
