"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { ListingCard } from "@/components/listings/ListingCard";
import { fetchFeaturedListings } from "@/services/listings";
import type { ListingCardData } from "@/types";

export function FeaturedListings() {
  const [items, setItems] = useState<ListingCardData[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function load(): Promise<void> {
      try {
        const result = await fetchFeaturedListings(8);
        if (cancelled) return;
        setItems(result);
        setFailed(false);
      } catch {
        if (cancelled) return;
        setFailed(true);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-primary">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Hand-picked
          </p>
          <h2 className="mt-1.5 text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
            Featured listings
          </h2>
          <p className="mt-1 text-sm text-muted">
            Standout items curated by our moderation team from approved sellers.
          </p>
        </div>
        <Link
          href="/browse"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20"
        >
          Browse all listings
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>

      {items === null && !failed ? (
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="overflow-hidden rounded-3xl border border-border bg-card shadow-sm"
            >
              <div className="aspect-[4/3] animate-pulse bg-card-muted" />
              <div className="space-y-2 p-4">
                <div className="h-4 w-3/4 animate-pulse rounded bg-card-muted" />
                <div className="h-5 w-1/2 animate-pulse rounded bg-card-muted" />
                <div className="h-3 w-2/3 animate-pulse rounded bg-card-muted" />
              </div>
            </div>
          ))}
        </div>
      ) : items && items.length > 0 ? (
        <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {items.map((listing) => (
            <li key={listing.id}>
              <ListingCard listing={listing} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-6 rounded-3xl border border-dashed border-border bg-card/70 p-8 text-center">
          <p className="text-sm font-semibold text-foreground">
            No featured listings yet
          </p>
          <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-muted">
            Approved items picked by our team will appear here. In the meantime,
            explore everything currently available.
          </p>
          <Link
            href="/browse"
            className="mt-4 inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/30"
          >
            Browse listings
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      )}
    </section>
  );
}
