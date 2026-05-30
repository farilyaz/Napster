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
  title: "Nap Code | Code Securely & Write Anti Slop Code With AI",
  description: "Nap Code is an AI coding CLI for secure production work, helping teams write anti-slop code, review risky changes, and ship faster.",
  path: "/",
});

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${absoluteUrl("/")}#organization`,
      name: "Nap Code",
      url: absoluteUrl("/"),
      logo: {
        "@type": "ImageObject",
        url: absoluteUrl("/logo.svg"),
      },
      contactPoint: {
        "@type": "ContactPoint",
        email: "support@nap-code.com",
        contactType: "customer support",
      },
    },
    {
      "@type": "WebSite",
      "@id": `${absoluteUrl("/")}#website`,
      name: "Nap Code",
      url: absoluteUrl("/"),
      publisher: {
        "@id": `${absoluteUrl("/")}#organization`,
      },
      description: "Nap Code is an AI coding CLI for secure production work, helping teams write anti-slop code, review risky changes, and ship faster.",
    },
    {
      "@type": "SoftwareApplication",
      "@id": `${absoluteUrl("/")}#software`,
      name: "Nap CLI",
      alternateName: "Nap Code",
      applicationCategory: "DeveloperApplication",
      operatingSystem: "macOS, Windows, Linux",
      url: absoluteUrl("/"),
      description: "Nap Code is an AI coding CLI for secure production work, helping teams write anti-slop code, review risky changes, and ship faster.",
      publisher: {
        "@id": `${absoluteUrl("/")}#organization`,
      },
    },
  ],
};

export default function Home() {
  return (
    <div className="flex flex-col items-center">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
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
