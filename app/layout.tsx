import type { Metadata } from "next";
import { Fustat, Geist, Geist_Mono, Sarina } from "next/font/google";
import Script from "next/script";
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
const fustat = Fustat({
  variable: "--font-fustat",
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
    title: "Nap Code | Secure AI Coding CLI for Anti-Slop Code",
    description: "Nap Code is a secure AI coding CLI that helps teams write anti-slop code, review risky changes, and ship production software faster.",
    path: "/",
    image: "/logo.png",
  }),
  title: {
    default: "Nap Code | Secure AI Coding CLI for Anti-Slop Code",
    template: "%s | Nap Code",
  },
  applicationName: "Nap Code",
  authors: [{ name: "Nap Code" }],
  creator: "Nap Code",
  publisher: "Nap Code",
  icons: {
    icon: [{ url: "/logo.png", type: "image/png" }],
    shortcut: ["/logo.png"],
    apple: "/logo.png",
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
        url: absoluteUrl("/logo.png"),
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
      description: "Nap Code is a secure AI coding CLI that helps teams write anti-slop code, review risky changes, and ship production software faster.",
    },
  ],
};

export default function RootLayout({children}: Readonly<{children: React.ReactNode;}>) {
  return (
    <html lang="en" className={`${fustat.className} h-full antialiased`} suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(() => {
  const root = document.documentElement;
  const key = "nap-site-max-viewport-width";
  const desktopMinWidth = 1280;
  const minGutterTotal = 40;
  const maxGutterTotal = 160;

  let largestDesktopWidth = 0;
  let frame = 0;

  const readStoredWidth = () => {
    try {
      return Number.parseFloat(window.sessionStorage.getItem(key) || "0") || 0;
    } catch {
      return 0;
    }
  };

  const writeStoredWidth = (value) => {
    try {
      window.sessionStorage.setItem(key, String(value));
    } catch {}
  };

  const updateContentWidth = () => {
    const viewportWidth = window.innerWidth;

    if (viewportWidth >= desktopMinWidth && viewportWidth > largestDesktopWidth) {
      largestDesktopWidth = viewportWidth;
      writeStoredWidth(largestDesktopWidth);
    }

    const contentWidth = largestDesktopWidth
      ? largestDesktopWidth - maxGutterTotal
      : viewportWidth >= desktopMinWidth
        ? viewportWidth - maxGutterTotal
        : viewportWidth - minGutterTotal;

    root.style.setProperty("--site-content-width", Math.max(0, contentWidth) + "px");
  };

  const scheduleUpdate = () => {
    if (frame) return;
    frame = window.requestAnimationFrame(() => {
      frame = 0;
      updateContentWidth();
    });
  };

  largestDesktopWidth = readStoredWidth();
  updateContentWidth();
  window.addEventListener("resize", scheduleUpdate, { passive: true });
})();`,
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(identityStructuredData) }}
        />
      </head>
      <body className="min-h-full flex flex-col" suppressHydrationWarning>
        <Script
          src="https://www.googletagmanager.com/gtag/js?id=G-GE0ZBNMT7G"
          strategy="lazyOnload"
        />
        <Script id="google-analytics" strategy="lazyOnload">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', 'G-GE0ZBNMT7G');
          `}
        </Script>

        {children}

      </body>
    </html>
  );
}
