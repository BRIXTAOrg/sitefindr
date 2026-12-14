"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, X, MapPin } from "lucide-react";
import LinkButton from "@/components/ui/link-button";

const links = [
  { href: "/active-sites", label: "Live pin codes" },
  { href: "/#how", label: "How it works" },
  { href: "/#dossier", label: "What you get" },
  { href: "/plans", label: "Plans" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

export default function NavBar() {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 w-full border-b border-white/10 bg-[#07090C]/95 backdrop-blur-sm">
      <div className="max-w-6xl mx-auto px-4 sm:px-5 h-16 flex items-center justify-between gap-2">
        <Link
          href="/"
          onClick={() => setOpen(false)}
          className="flex items-center gap-2 text-ink-white shrink-0 min-h-11"
        >
          <span className="font-display text-lg sm:text-xl font-extrabold">SiteFindr</span>
        </Link>

        <nav className="flex items-center gap-2 sm:gap-5" aria-label="Main">
          {links.slice(0, 5).map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="hidden text-sm font-semibold text-ink-white/80 transition-colors hover:text-ink-white md:inline"
            >
              {l.label}
            </Link>
          ))}

          <Link
            href="/active-sites"
            onClick={() => setOpen(false)}
            className="md:hidden inline-flex items-center gap-1 min-h-11 px-3 rounded-md border border-white/20 text-xs font-semibold text-ink-white hover:bg-white/10"
          >
            <MapPin className="w-3.5 h-3.5 text-brixta-accent" />
            Pins
          </Link>

          <LinkButton
            href="/plans"
            size="sm"
            className="min-h-11 px-3.5 bg-brixta-accent text-xs sm:text-sm font-semibold text-navy-primary hover:bg-brixta-accent/85"
          >
            See plans
          </LinkButton>

          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-md border border-white/15 text-ink-white hover:bg-white/10"
          >
            {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </nav>
      </div>

      {open && (
        <div className="md:hidden border-t border-white/10 bg-[#07090C] px-4 py-3 space-y-1">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              onClick={() => setOpen(false)}
              className="flex items-center justify-between min-h-11 px-3 rounded-sm text-sm font-semibold text-ink-white/90 hover:bg-white/10"
            >
              <span>{l.label}</span>
            </Link>
          ))}
        </div>
      )}
    </header>
  );
}