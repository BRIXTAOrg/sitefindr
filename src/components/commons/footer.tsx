import Link from "next/link";
import { BUSINESS as B } from "@/lib/business";

const col = "space-y-2 text-sm text-ink-white/70";
const a = "transition-colors hover:text-ink-white";

export default function Footer() {
  return (
    <footer className="bg-space text-ink-white">
      <div className="mx-auto grid max-w-6xl gap-10 px-6 py-14 md:grid-cols-[1.4fr_1fr_1fr_1.15fr]">
        <div>
          <p className="font-display text-xl font-extrabold">SiteFindr</p>
          <p className="mt-3 max-w-sm text-sm text-ink-white/70">
            The satellite-based construction intelligence platform by Dulfer Cement.
          </p>
        </div>

        <ul className={col}>
          <li className="font-semibold text-ink-white">Company</li>
          <li><Link className={a} href="/about">About</Link></li>
          <li><Link className={a} href="/plans">Plans and pricing</Link></li>
          <li><Link className={a} href="/contact">Contact</Link></li>
          <li><a className={a} href="https://dulfercement.co.in">dulfercement.co.in</a></li>
          <li><a className={a} href="https://brixta.site">brixta.site</a></li>
        </ul>

        <ul className={col}>
          <li className="font-semibold text-ink-white">Coverage</li>
          <li><Link className={a} href="/construction-sites-guwahati">Construction Sites in Guwahati</Link></li>
          <li><Link className={a} href="/northeast-construction-intelligence">Assam & Northeast Coverage</Link></li>
          <li><Link className={a} href="/guwahati/781028">Beltola (781028) Sites</Link></li>
          <li><Link className={a} href="/guwahati/781019">Kahilipara (781019) Sites</Link></li>
          <li><Link className={a} href="/guwahati/781006">Dispur / Ganeshguri (781006)</Link></li>
        </ul>

        <ul className={col}>
          <li className="font-semibold text-ink-white">Policies</li>
          <li><Link className={a} href="/terms">Terms and Conditions</Link></li>
          <li><Link className={a} href="/privacy">Privacy Policy</Link></li>
          <li><Link className={a} href="/refund-policy">Cancellation and Refund</Link></li>
          <li><Link className={a} href="/shipping-policy">Delivery Policy</Link></li>
        </ul>
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-6 py-5 text-xs text-ink-white/60">
          <span>© 2026 Brixta. All rights reserved.</span>
          <span>
            <a className={a} href={`tel:${B.phoneHref}`}>{B.phone}</a> ·{" "}
            <a className={a} href={`mailto:${B.email}`}>{B.email}</a>
          </span>
        </div>
      </div>
    </footer>
  );
}