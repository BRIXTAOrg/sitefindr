import type { Metadata } from "next";
import { Suspense } from "react";
import { Poppins, Montserrat } from "next/font/google";
import NavBar from "@/components/commons/navBar";
import Footer from "@/components/commons/footer";
import FloatingWhatsApp from "@/components/commons/FloatingWhatsApp";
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

export const metadata: Metadata = {
  title: "SiteFindr — Satellite-Detected Construction Leads",
  description:
    "Active construction site leads detected from satellite data across Guwahati. Exclusive area locks, delivered within 24 hours.",
  icons: {
    icon: "/SiteFindr.ico",
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${poppins.variable} ${montserrat.variable}`}
      data-scroll-behavior="smooth"
    >
      <body className="antialiased selection:bg-accent/30 selection:text-ink">
        <Clarity />
        <AttributionCapture />
        <NavBar />
        {children}
        <Footer />
        <Suspense fallback={null}>
          <FloatingWhatsApp />
        </Suspense>
      </body>
    </html>
  );
}