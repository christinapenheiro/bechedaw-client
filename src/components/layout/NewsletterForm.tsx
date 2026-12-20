"use client";

import { useState, type FormEvent } from "react";
import { Send } from "lucide-react";
import { toast } from "sonner";

/**
 * FR-006: the newsletter subscription is intentionally UI-only (no backend
 * persistence) and gives visual feedback without calling any API.
 */
export function NewsletterForm() {
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      toast.error("Enter a valid email address to subscribe.");
      return;
    }
    setSubscribed(true);
    setEmail("");
    toast.success("Thanks for subscribing! Newsletter updates are coming soon.");
  }

  return (
    <div className="space-y-2">
      <form onSubmit={handleSubmit} className="flex gap-2">
        <label htmlFor="newsletter-email" className="sr-only">
          Email address for newsletter
        </label>
        <input
          id="newsletter-email"
          type="email"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            if (subscribed) setSubscribed(false);
          }}
          placeholder="you@example.com"
          autoComplete="email"
          className="h-10 min-w-0 flex-1 rounded-xl border border-white/15 bg-white/10 px-3 text-sm text-white placeholder:text-stone-400 focus-visible:border-teal-300 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-teal-400/20"
        />
        <button
          type="submit"
          aria-label="Subscribe to newsletter"
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-500 text-white transition-colors hover:bg-teal-400 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-teal-300/40"
        >
          <Send className="h-4 w-4" aria-hidden="true" />
        </button>
      </form>
      <p className="text-xs text-stone-400" aria-live="polite">
        {subscribed
          ? "You're on the list for future updates."
          : "Occasional marketplace updates. No spam."}
      </p>
    </div>
  );
}
