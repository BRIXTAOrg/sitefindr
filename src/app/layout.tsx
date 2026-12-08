import type { Metadata } from "next";
import { Poppins, Montserrat } from "next/font/google";
import "./globals.css";
import NavBar from "@/components/commons/navBar";
import Footer from "@/components/commons/footer";

const poppins = Poppins({ subsets: ["latin"], weight: ["700", "800"], variable: "--font-poppins", display: "swap" });
const montserrat = Montserrat({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-montserrat", display: "swap" });

export const metadata: Metadata = {
  title: "SiteMind | Satellite-based construction intelligence by Brixta",
  description:
    "Satellite-detected, field-verified construction site dossiers for cement, TMT, paint, PVC, electrical and interiors companies across Northeast India.",
  icons: { icon: "/brixta.ico" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${poppins.variable} ${montserrat.variable}`}>
      <body className="min-h-screen bg-[#FCFCFD] text-[#0D263C] font-sans antialiased selection:bg-[#082848] selection:text-[#FCFCFD]">
        <NavBar />
        <main>{children}</main>
        <Footer />
      </body>
    </html>
  );
}