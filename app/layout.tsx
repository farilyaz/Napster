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
    title: "Nap Code | Code With AI Securely",
    description: "AI CLI orchestration for writing secure, anti-slop, production-ready code.",
    path: "/",
    image: "/images/enterprise.svg",
  }),
  title: {
    default: "Nap Code | Code With AI Securely",
    template: "%s | Nap Code",
  },
  applicationName: "Nap Code",
  authors: [{ name: "Nap Code" }],
  creator: "Nap Code",
  publisher: "Nap Code",
  icons: {
    icon: absoluteUrl("/images/enterprise.svg"),
    apple: absoluteUrl("/images/enterprise.svg"),
  },
};

export default function RootLayout({children}: Readonly<{children: React.ReactNode;}>) {
  return (
    <html lang="en" className={` ${wix.variable}  h-full antialiased`} suppressHydrationWarning>
      <body className="min-h-full flex flex-col" suppressHydrationWarning>

        {children}

      </body>
    </html>
  );
}
