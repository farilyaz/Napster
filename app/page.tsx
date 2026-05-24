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
import { pageMetadata } from "@/lib/seo";
import type { Metadata } from "next";

export const metadata: Metadata = pageMetadata({
  title: "Nap Code | Code With AI Securely",
  description: "Nap is a security-focused AI coding CLI for anti-slop code, production codebases, and safer engineering workflows.",
  path: "/",
});

export default function Home() {
  return (
    <div className="flex flex-col items-center">
      <h1 className="sr-only">  Nap CLI is an AI coding agent for the terminal focused on secure code generation, parallel agents, and enterprise development workflows
      </h1>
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
