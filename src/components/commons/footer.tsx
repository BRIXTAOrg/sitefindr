import Link from "next/link";

const col = "space-y-2 text-sm text-ink-white/70";
const a = "transition-colors hover:text-ink-white";

export default function Footer() {
  return (
    <footer className="bg-space text-ink-white">
      <div className="mx-auto grid max-w-6xl gap-10 px-6 py-14 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <p className="font-display text-xl font-extrabold">SiteMind</p>
          <p className="mt-3 max-w-sm text-sm text-ink-white/70">
            The satellite-based construction intelligence platform by Brixta. Built in Guwahati for sales teams across the Northeast.
          </p>
        </div>
        <ul className={col}>
          <li className="font-semibold text-ink-white">Company</li>
          <li><Link className={a} href="/about">About SiteMind</Link></li>
          <li><Link className={a} href="/contact">Contact</Link></li>
          <li><a className={a} href="https://brixta.site">brixta.site</a></li>
        </ul>
        <ul className={col}>
          <li className="font-semibold text-ink-white">Reach us</li>
          <li><a className={a} href="tel:+917635874931">+91 76358 74931</a></li>
          <li><a className={a} href="mailto:connect@brixta.site">connect@brixta.site</a></li>
          <li>Guwahati, Assam, India</li>
        </ul>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-6 py-5 text-xs text-ink-white/60">
          <span>© 2026 Brixta. All rights reserved.</span>
          <span className="flex gap-5">
            <Link className={a} href="/privacy">Privacy Policy</Link>
            <Link className={a} href="/terms">Terms of Use</Link>
          </span>
        </div>
      </div>
    </footer>
  );
}