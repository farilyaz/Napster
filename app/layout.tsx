import type { Metadata } from "next";
import { Geist, Geist_Mono, Wix_Madefor_Text, Sarina } from "next/font/google";
import "./globals.css";
import { absoluteUrl, pageMetadata, siteUrl } from "@/lib/seo";


const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});
const wix = Wix_Madefor_Text({
  variable: "--font-wix-madefor-text",
  subsets: ["latin"],
});

const sarina = Sarina({
  variable: "--font-sarina",
  subsets: ["latin"],
  weight: "400",
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  ...pageMetadata({
    title: "Nap Code | Code Securely & Write Anti Slop Code With AI",
    description: "Nap Code is an AI coding CLI for secure production work, helping teams write anti-slop code, review risky changes, and ship faster.",
    path: "/",
    image: "/logo.svg",
  }),
  title: {
    default: "Nap Code | Code Securely & Write Anti Slop Code With AI",
    template: "%s | Nap Code",
  },
  applicationName: "Nap Code",
  authors: [{ name: "Nap Code" }],
  creator: "Nap Code",
  publisher: "Nap Code",
  icons: {
    icon: [{ url: "/favicon.svg", type: "image/svg+xml" }],
    shortcut: ["/favicon.svg"],
    apple: "/favicon.svg",
  },
};

const identityStructuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${absoluteUrl("/")}#organization`,
      name: "Nap Code",
      legalName: "Nap Code",
      url: absoluteUrl("/"),
      email: "support@nap-code.com",
      logo: {
        "@type": "ImageObject",
        url: absoluteUrl("/logo.svg"),
      },
      contactPoint: {
        "@type": "ContactPoint",
        email: "support@nap-code.com",
        contactType: "customer support",
        availableLanguage: "English",
      },
      knowsAbout: [
        "AI coding agents",
        "secure code review",
        "terminal coding tools",
        "anti-slop code",
        "developer tooling",
      ],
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
  ],
};

export default function RootLayout({children}: Readonly<{children: React.ReactNode;}>) {
  return (
    <html lang="en" className={` ${wix.variable}  h-full antialiased`} suppressHydrationWarning>
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(identityStructuredData) }}
        />
      </head>
      <body className="min-h-full flex flex-col" suppressHydrationWarning>

        {children}

      </body>
    </html>
  );
}
