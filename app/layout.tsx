import type { Metadata } from "next";
import { Geist, Geist_Mono, Wix_Madefor_Text, Sarina } from "next/font/google";
import "./globals.css";
import { pageMetadata, siteUrl } from "@/lib/seo";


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

export default function RootLayout({children}: Readonly<{children: React.ReactNode;}>) {
  return (
    <html lang="en" className={` ${wix.variable}  h-full antialiased`} suppressHydrationWarning>
      <body className="min-h-full flex flex-col" suppressHydrationWarning>

        {children}

      </body>
    </html>
  );
}
