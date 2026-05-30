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
import { absoluteUrl, pageMetadata } from "@/lib/seo";
import type { Metadata } from "next";

export const metadata: Metadata = pageMetadata({
  title: "Nap Code | Secure AI Coding CLI for Anti-Slop Code",
  description: "Nap Code is a secure AI coding CLI that helps teams write anti-slop code, review risky changes, and ship production software faster.",
  path: "/",
});

const structuredData = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  "@id": `${absoluteUrl("/")}#software`,
  name: "Nap CLI",
  alternateName: "Nap Code",
  applicationCategory: "DeveloperApplication",
  operatingSystem: "macOS, Windows, Linux",
  url: absoluteUrl("/"),
  description: "Nap Code is a secure AI coding CLI that helps teams write anti-slop code, review risky changes, and ship production software faster.",
  publisher: {
    "@id": `${absoluteUrl("/")}#organization`,
  },
};

export default function Home() {
  return (
    <div className="flex flex-col items-center">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <h1 className="sr-only">  Nap Code is a secure AI coding CLI for anti-slop code, AI code review, and production software development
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
