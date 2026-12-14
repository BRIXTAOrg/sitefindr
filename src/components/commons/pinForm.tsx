"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { track } from "@/lib/analytics/track";

export default function PinForm({ initialPin = "" }: { initialPin?: string }) {
  const [pin, setPin] = useState(initialPin);
  const [error, setError] = useState("");
  const router = useRouter();

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const cleaned = pin.trim();
    if (!/^[0-9]{6}$/.test(cleaned)) {
      setError("Enter a valid 6-digit pin code.");
      return;
    }
    setError("");
    track("pin_search", { pin: cleaned });
    router.push(`/sites?pin=${cleaned}`);
  }

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-md space-y-2">
      <div className="flex flex-col sm:flex-row gap-2.5">
        <input
          type="text"
          inputMode="numeric"
          autoComplete="postal-code"
          enterKeyHint="search"
          maxLength={6}
          value={pin}
          onChange={(e) => {
            setPin(e.target.value.replace(/\D/g, "").slice(0, 6));
            if (error) setError("");
          }}
          placeholder="Enter 6-digit pin code (e.g. 781028)"
          aria-label="Pin code"
          className="w-full h-12 min-h-12 sm:flex-1 px-4 bg-navy-logo/85 border border-white/25 rounded-sm text-ink placeholder:text-white/45 text-base font-medium focus:outline-none focus:border-accent transition-colors"
        />
        <button
          type="submit"
          className="w-full sm:w-auto h-12 min-h-12 px-6 bg-ink text-navy-primary hover:bg-white/90 rounded-sm text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer shrink-0"
        >
          Check sites
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
      {error && <p className="text-xs text-red-400">{error}</p>}
    </form>
  );
}