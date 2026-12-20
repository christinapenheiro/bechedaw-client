import type { Metadata } from "next";
import Link from "next/link";
import { Compass, Search } from "lucide-react";

export const metadata: Metadata = {
  title: "Browse Listings",
  description:
    "Browse pre-owned goods listed by approved sellers on Bechedaw.com. Search, filter, and sorting tools are coming soon.",
};

export default function BrowsePage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6 lg:px-8 lg:py-24">
      <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 text-primary">
        <Search className="h-8 w-8" aria-hidden="true" />
      </span>
      <p className="mt-6 text-xs font-semibold uppercase tracking-wider text-primary">
        Marketplace
      </p>
      <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
        Browse Listings
      </h1>
      <p className="mx-auto mt-3 max-w-xl text-base leading-relaxed text-stone-600">
        Public listing discovery — with search, filters, sorting, and pagination
        handled entirely by the server — is part of Milestone 4. The navbar
        search bar is already wired to this page and will work as soon as
        listings launch.
      </p>
      <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
        <Link
          href="/"
          className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/30"
        >
          <Compass className="h-4 w-4" aria-hidden="true" />
          Back to home
        </Link>
        <Link
          href="/register?role=seller"
          className="inline-flex h-11 items-center justify-center rounded-xl border border-border bg-card px-5 text-sm font-semibold text-foreground shadow-sm transition-colors hover:bg-card-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
        >
          Start selling
        </Link>
      </div>
    </div>
  );
}
