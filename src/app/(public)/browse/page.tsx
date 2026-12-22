import type { Metadata } from "next";
import { Suspense } from "react";
import { Search } from "lucide-react";
import { BrowseListings } from "@/components/listings/BrowseListings";
import { LoadingPanel } from "@/components/ui/loading-panel";

export const metadata: Metadata = {
  title: "Browse Listings",
  description:
    "Browse pre-owned goods listed by approved sellers on Bechedaw.com. Search, filter by category, condition, price in BDT, and location, and sort results.",
};

export default function BrowsePage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <header className="mx-auto max-w-2xl text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <Search className="h-7 w-7" aria-hidden="true" />
        </span>
        <p className="mt-5 text-xs font-semibold uppercase tracking-wider text-primary">
          Marketplace
        </p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
          Browse Listings
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-base leading-relaxed text-stone-600">
          Discover quality pre-owned items from approved sellers across
          Bangladesh. Filter by category, condition, price in BDT, and city.
        </p>
      </header>

      <div className="mt-10">
        <Suspense
          fallback={<LoadingPanel label="Loading listings…" withSkeleton />}
        >
          <BrowseListings />
        </Suspense>
      </div>
    </div>
  );
}
