import Link from "next/link";
import LinkButton from "@/components/ui/link-button";

const links = [
  { href: "/#how", label: "How it works" },
  { href: "/#dossier", label: "What you get" },
  { href: "/plans", label: "Plans" },
  { href: "/about", label: "About" },
];

export default function NavBar() {
  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-space/80 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
        <Link href="/" className="flex items-baseline gap-2 text-ink-white">
          <span className="font-display text-xl font-extrabold">SiteMind</span>
          <span className="hidden font-display text-xs font-extrabold text-ink-white/60 sm:inline">by brixta.</span>
        </Link>
        <nav className="flex items-center gap-6" aria-label="Main">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="hidden text-sm font-semibold text-ink-white/80 transition-colors hover:text-ink-white md:inline">
              {l.label}
            </Link>
          ))}
          <LinkButton href="/plans" size="sm" className="bg-brixta-accent font-semibold text-navy-primary hover:bg-brixta-accent/85">See plans</LinkButton>
        </nav>
      </div>
    </header>
  );
}