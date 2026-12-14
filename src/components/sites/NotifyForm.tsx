"use client";

import { useState, FormEvent } from "react";

export default function NotifyForm({ pincode }: { pincode: string }) {
  const [pin, setPin] = useState(pincode);
  const [whatsapp, setWhatsapp] = useState("+91");
  const [status, setStatus] = useState<"idle" | "saving" | "done" | "error">("idle");
  const [msg, setMsg] = useState("");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setStatus("saving");
    setMsg("");
    try {
      const res = await fetch("/api/notify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pincode: pin, whatsapp }),
      });
      const json = await res.json();
      if (!res.ok) {
        setStatus("error");
        setMsg(json.error || "Could not save your request.");
        return;
      }
      setStatus("done");
      setMsg("Saved. We will message you on WhatsApp once this pin code goes live.");
    } catch {
      setStatus("error");
      setMsg("Network error. Please try again.");
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3 pt-2">
      <div className="flex flex-col sm:flex-row gap-2.5">
        {!pincode && (
          <input
            type="text"
            inputMode="numeric"
            autoComplete="postal-code"
            enterKeyHint="next"
            maxLength={6}
            required
            data-clarity-mask="True"
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
            placeholder="6-digit pin code"
            className="sm:w-36 h-11 min-h-11 px-3.5 bg-obsidian border border-white/20 rounded-sm text-base text-ink placeholder:text-white/40 focus:outline-none focus:border-accent"
          />
        )}
        <input
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          enterKeyHint="send"
          required
          data-clarity-mask="True"
          value={whatsapp}
          onChange={(e) => setWhatsapp(e.target.value)}
          placeholder="+91 WhatsApp number"
          className="flex-1 h-11 min-h-11 px-3.5 bg-obsidian border border-white/20 rounded-sm text-base text-ink placeholder:text-white/40 focus:outline-none focus:border-accent"
        />
        <button
          type="submit"
          disabled={status === "saving" || status === "done"}
          className="h-11 min-h-11 px-5 bg-ink text-navy-primary hover:bg-white/90 disabled:opacity-50 rounded-sm text-sm font-semibold cursor-pointer shrink-0"
        >
          {status === "saving" ? "Saving..." : status === "done" ? "Saved" : "Notify me"}
        </button>
      </div>
      {msg && (
        <p className={`text-xs ${status === "error" ? "text-red-400" : "text-accent"}`}>
          {msg}
        </p>
      )}
    </form>
  );
}