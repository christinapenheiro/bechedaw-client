import Link from "next/link";
import { Mail, MapPin } from "lucide-react";
import { Logo } from "@/components/ui/logo";
import { NewsletterForm } from "@/components/layout/NewsletterForm";

const QUICK_LINKS = [
  { href: "/", label: "Home" },
  { href: "/browse", label: "Browse Listings" },
  { href: "/categories", label: "Categories" },
  { href: "/about", label: "About Us" },
  { href: "/contact", label: "Contact Us" },
  { href: "/terms", label: "Terms & Conditions" },
] as const;

const SUPPORT_EMAIL = "support@bechedaw.com";

function XLogo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor" className={className}>
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231 5.451-6.231Zm-1.161 17.52h1.833L7.084 4.126H5.117l11.966 15.644Z" />
    </svg>
  );
}

function FacebookLogo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor" className={className}>
      <path d="M13.5 21v-8.25h2.78l.42-3.23H13.5V7.46c0-.93.26-1.57 1.6-1.57h1.7V3.01c-.3-.04-1.31-.13-2.49-.13-2.47 0-4.16 1.5-4.16 4.27v2.38H7.36v3.23h2.79V21h3.35Z" />
    </svg>
  );
}

function InstagramLogo({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.2" cy="6.8" r="0.9" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function Footer() {
  return (
    <footer className="mt-auto bg-stone-950 text-stone-300">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-4">
            <Logo inverted showTagline />
            <p className="max-w-sm text-sm leading-relaxed text-stone-400">
              Bechedaw.com is a community marketplace for buying and selling
              pre-owned goods across Bangladesh. Trade directly with approved
              sellers and pay securely in BDT.
            </p>
            <div className="flex items-center gap-3">
              <a
                href="https://x.com/bechedaw"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Bechedaw.com on X"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-teal-300/40"
              >
                <XLogo className="h-4 w-4" />
              </a>
              <a
                href="https://www.facebook.com/bechedaw"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Bechedaw.com on Facebook"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-teal-300/40"
              >
                <FacebookLogo className="h-4 w-4" />
              </a>
              <a
                href="https://www.instagram.com/bechedaw"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Bechedaw.com on Instagram"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-teal-300/40"
              >
                <InstagramLogo className="h-4 w-4" />
              </a>
            </div>
          </div>

          <div className="lg:col-span-2">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-white">
              Quick Links
            </h2>
            <ul className="mt-4 space-y-2.5">
              {QUICK_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-sm text-stone-400 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-300 rounded"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-3">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-white">
              Contact
            </h2>
            <ul className="mt-4 space-y-3 text-sm text-stone-400">
              <li className="flex items-start gap-2.5">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-teal-400" aria-hidden="true" />
                <a
                  href={`mailto:${SUPPORT_EMAIL}`}
                  className="transition-colors hover:text-white"
                >
                  {SUPPORT_EMAIL}
                </a>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-teal-400" aria-hidden="true" />
                <span>Dhaka, Bangladesh</span>
              </li>
            </ul>
            <p className="mt-4 text-xs leading-relaxed text-stone-500">
              Have a question about a listing, order, or your account? Reach out
              through our{" "}
              <Link href="/contact" className="text-teal-400 underline-offset-2 hover:underline">
                contact page
              </Link>
              .
            </p>
          </div>

          <div className="lg:col-span-3">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-white">
              Newsletter
            </h2>
            <p className="mt-4 mb-3 text-sm text-stone-400">
              Get notified about new features and community highlights.
            </p>
            <NewsletterForm />
          </div>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-5 text-xs text-stone-500 sm:flex-row sm:px-6 lg:px-8">
          <p>© 2026 Bechedaw.com. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <Link href="/terms" className="transition-colors hover:text-stone-300">
              Terms &amp; Conditions
            </Link>
            <Link href="/contact" className="transition-colors hover:text-stone-300">
              Support
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
