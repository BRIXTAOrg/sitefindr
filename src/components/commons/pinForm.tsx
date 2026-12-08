"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function PinForm() {
  const [pin, setPin] = useState("");
  const router = useRouter();
  const valid = /^\d{6}$/.test(pin);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (valid) router.push(`/plans?pin=${pin}`);
      }}
      className="flex w-full max-w-md flex-col gap-2 sm:flex-row"
    >
      <label htmlFor="pin" className="sr-only">Pin code</label>
      <input
        id="pin"
        inputMode="numeric"
        maxLength={6}
        value={pin}
        onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
        placeholder="Enter your 6-digit pin code"
        className="h-12 flex-1 rounded-md border border-white/25 bg-white/10 px-4 text-white placeholder:text-white/50 focus:border-brixta-accent focus:outline-none"
      />
      <button
        type="submit"
        disabled={!valid}
        className="h-12 rounded-md bg-brixta-accent px-6 font-semibold text-space transition-colors hover:bg-brixta-accent/85 disabled:cursor-not-allowed disabled:opacity-50"
      >
        See active sites
      </button>
    </form>
  );
}