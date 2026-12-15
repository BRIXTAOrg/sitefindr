import type { Metadata } from "next";
import { Suspense } from "react";
import { Poppins, Montserrat } from "next/font/google";
import NavBar from "@/components/commons/navBar";
import Footer from "@/components/commons/footer";
import FloatingWhatsApp from "@/components/commons/FloatingWhatsApp";
import SiteChrome from "@/components/commons/SiteChrome";
import Clarity from "@/components/analytics/Clarity";
import AttributionCapture from "@/components/analytics/AttributionCapture";
import "./globals.css";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["300", "400", "600", "800"],
  variable: "--font-poppins",
});

const montserrat = Montserrat({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-montserrat",
});

const orgJsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "https://sitefindr.dulfercement.co.in/#organization",
      name: "SiteFindr",
      url: "https://sitefindr.dulfercement.co.in",
      areaServed: [
        { "@type": "City", name: "Guwahati" },
        { "@type": "State", name: "Assam" },
        { "@type": "AdministrativeArea", name: "Northeast India" },
      ],
      address: {
        "@type": "PostalAddress",
        addressLocality: "Guwahati",
        addressRegion: "Assam",
        addressCountry: "IN",
      },
    },
    {
      "@type": "WebSite",
      "@id": "https://sitefindr.dulfercement.co.in/#website",
      url: "https://sitefindr.dulfercement.co.in",
      name: "SiteFindr",
      publisher: { "@id": "https://sitefindr.dulfercement.co.in/#organization" },
      potentialAction: {
        "@type": "SearchAction",
        target: "https://sitefindr.dulfercement.co.in/sites?pin={search_term_string}",
        "query-input": "required name=search_term_string",
      },
    },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL("https://sitefindr.dulfercement.co.in"),
  title: {
    default: "SiteFindr | Active Construction Sites in Guwahati, Assam & Northeast India",
    template: "%s | SiteFindr",
  },
  description:
    "Satellite-detected active construction sites across Guwahati, Assam, and Northeast India. Filter ongoing building projects by pin code, build stage, and lock exclusive leads.",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icon-512.png", type: "image/png", sizes: "512x512" },
    ],
    shortcut: "/favicon.ico",
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  manifest: "/manifest.webmanifest",
  keywords: [
    "construction sites in Guwahati",
    "ongoing construction projects in Guwahati",
    "construction news Assam",
    "upcoming construction projects in Assam",
    "construction sites in Northeast India",
    "building construction leads Guwahati",
    "Beltola construction sites 781028",
    "Six Mile Kahilipara Dispur Beltola Basistha Ahom Gaon Narengi Bonda Lokhra Garchuk Maligaon Boragaon Satgaon Amsing construction projects",
  ],
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    siteName: "SiteFindr",
    locale: "en_IN",
    url: "https://sitefindr.dulfercement.co.in",
    title: "SiteFindr | Active Construction Sites in Guwahati, Assam & Northeast India",
    description:
      "Track active construction sites across Guwahati pin codes with satellite stage detection, Google Maps coordinates, and 15-to-30-day exclusive buyer locks.",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-snippet": -1,
      "max-image-preview": "large",
      "max-video-preview": -1,
    },
  },
  verification: {
    google: "pkBZFhRNq7a3_wU6fDa35g5o82xRWzTjiuHwEl0u6sE",
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${poppins.variable} ${montserrat.variable}`}
    >
      <body className="bg-obsidian text-ink antialiased">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(orgJsonLd) }}
        />
        <Clarity />
        <Suspense fallback={null}>
          <AttributionCapture />
        </Suspense>
        <SiteChrome>
          <NavBar />
        </SiteChrome>
        {children}
        <SiteChrome>
          <Footer />
          <Suspense fallback={null}>
            <FloatingWhatsApp />
          </Suspense>
        </SiteChrome>
      </body>
    </html>
  );
}