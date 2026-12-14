"use client";

import { useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { WHATSAPP } from "@/lib/plans";
import { track } from "@/lib/analytics/track";

export default function FloatingWhatsApp() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [razorpayOpen, setRazorpayOpen] = useState(false);

  useEffect(() => {
    setRazorpayOpen(false);
  }, [pathname]);

  useEffect(() => {
    function handleRazorpayToggle(e: Event) {
      const detail = (e as CustomEvent<{ open?: boolean }>).detail;
      setRazorpayOpen(Boolean(detail?.open));
    }

    window.addEventListener("sitefindr:razorpay", handleRazorpayToggle);
    return () => {
      window.removeEventListener("sitefindr:razorpay", handleRazorpayToggle);
    };
  }, []);

  if (razorpayOpen) {
    return null;
  }

  const rawPin = (searchParams.get("pin") ?? "").trim();
  const validPin = /^[0-9]{6}$/.test(rawPin) ? rawPin : "";

  const text = validPin
    ? `Hi SiteFindr, I have a question about construction sites in pin code ${validPin}.`
    : "Hi SiteFindr, I have a question about construction site leads in Guwahati.";

  const href = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`;

  // Lift above mobile sticky bars on /sites and /checkout
  let bottomPosition = "bottom-5";
  if (pathname?.startsWith("/checkout")) {
    bottomPosition = "bottom-28 lg:bottom-5";
  } else if (pathname?.startsWith("/sites")) {
    bottomPosition = "bottom-24 md:bottom-5";
  }

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => track("whatsapp_click", validPin ? { pin: validPin } : undefined)}
      aria-label={
        validPin
          ? `Chat on WhatsApp about pin code ${validPin}`
          : "Chat on WhatsApp with SiteFindr"
      }
      className={`fixed right-4 sm:right-5 ${bottomPosition} z-40 w-12 h-12 rounded-full bg-[#25D366] text-[#07090C] shadow-lg shadow-black/40 border border-white/20 flex items-center justify-center hover:brightness-105 active:scale-95 transition`}
    >
      <svg
        viewBox="0 0 32 32"
        className="w-6 h-6 fill-current"
        aria-hidden="true"
      >
        <path d="M16.004 3C8.832 3 3 8.832 3 16.004c0 2.29.598 4.527 1.734 6.498L3 29l6.678-1.75A12.94 12.94 0 0 0 16.004 29C23.176 29 29 23.176 29 16.004S23.176 3 16.004 3Zm0 23.79c-2.01 0-3.98-.54-5.7-1.56l-.41-.24-3.96 1.04 1.06-3.86-.27-.42a10.74 10.74 0 0 1-1.65-5.75c0-5.94 4.83-10.77 10.78-10.77 5.94 0 10.77 4.83 10.77 10.77 0 5.95-4.83 10.79-10.62 10.79Zm5.91-8.08c-.32-.16-1.91-.94-2.21-1.05-.3-.11-.51-.16-.73.16-.22.32-.84 1.05-1.03 1.27-.19.22-.38.24-.7.08-.32-.16-1.36-.5-2.6-1.6-.96-.86-1.61-1.92-1.8-2.24-.19-.32-.02-.5.14-.66.15-.15.32-.38.48-.57.16-.19.22-.32.32-.54.11-.22.05-.4-.03-.57-.08-.16-.73-1.75-1-2.4-.26-.63-.53-.54-.73-.55h-.62c-.22 0-.57.08-.86.4-.3.32-1.13 1.11-1.13 2.7s1.16 3.13 1.32 3.35c.16.22 2.28 3.48 5.53 4.88.77.33 1.38.53 1.85.68.78.25 1.48.21 2.04.13.62-.09 1.91-.78 2.18-1.54.27-.76.27-1.41.19-1.54-.08-.13-.3-.21-.62-.37Z" />
      </svg>
    </a>
  );
}