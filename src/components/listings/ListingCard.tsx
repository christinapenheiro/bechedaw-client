"use client";

import Link from "next/link";
import { MapPin, Package, Star } from "lucide-react";
import { WishlistToggleButton } from "@/components/listings/WishlistToggleButton";
import { formatBdt } from "@/lib/utils";
import { LISTING_CONDITION_LABELS } from "@/schemas/listing";
import type { ListingCardData } from "@/types";

interface ListingCardProps {
  listing: ListingCardData;
}

export function ListingCard({ listing }: ListingCardProps) {
  const coverImage = listing.images[0];
  const seller = listing.seller;
  const sellerName = seller?.businessName ?? seller?.name ?? "Bechedaw seller";
  const locationLabel = listing.location.area
    ? `${listing.location.area}, ${listing.location.city}`
    : listing.location.city;

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-3xl border border-border bg-card shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md">
      <div
        role="img"
        aria-label={`${listing.title} cover image`}
        className="relative flex aspect-[4/3] items-center justify-center overflow-hidden bg-primary/10 bg-cover bg-center text-primary transition-transform duration-300 group-hover:scale-[1.01]"
        style={
          coverImage
            ? { backgroundImage: `url("${coverImage.replace(/"/g, "%22")}")` }
            : undefined
        }
      >
        {!coverImage ? <Package className="h-10 w-10" aria-hidden="true" /> : null}
        <span className="absolute left-3 top-3 rounded-full bg-stone-900/80 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-white backdrop-blur">
          {LISTING_CONDITION_LABELS[listing.condition]}
        </span>
        {listing.isFeatured ? (
          <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-accent-soft px-2.5 py-1 text-[11px] font-semibold text-amber-800 ring-1 ring-amber-200">
            <Star className="h-3 w-3 fill-current" aria-hidden="true" />
            Featured
          </span>
        ) : null}
        <WishlistToggleButton
          listingId={listing.id}
          listingTitle={listing.title}
          className="absolute bottom-3 right-3 z-10"
        />
      </div>

      <div className="flex flex-1 flex-col p-4">
        <h2 className="line-clamp-2 text-sm font-bold leading-snug text-foreground">
          <Link
            href={`/listings/${encodeURIComponent(listing.id)}`}
            className="rounded-sm transition-colors after:absolute after:inset-0 after:rounded-3xl after:content-[''] group-hover:text-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
          >
            {listing.title}
          </Link>
        </h2>
        <p className="mt-2 text-lg font-extrabold text-foreground">
          {formatBdt(listing.price)}
        </p>
        <p className="mt-1 text-xs font-medium text-muted">
          {listing.category?.name ?? "Uncategorised"}
        </p>
        <p className="mt-1 inline-flex items-center gap-1 text-xs text-muted">
          <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="truncate">{locationLabel}</span>
        </p>

        <div className="mt-auto pt-4">
          <div className="flex items-center justify-between gap-2 border-t border-border pt-3">
            <span className="min-w-0 truncate text-xs font-semibold text-stone-700">
              {sellerName}
            </span>
            {seller && seller.ratingCount > 0 ? (
              <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-amber-700">
                <Star className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                {seller.ratingAverage.toFixed(1)}
                <span className="font-normal text-muted">
                  ({seller.ratingCount})
                </span>
              </span>
            ) : (
              <span className="shrink-0 text-[11px] text-muted">New seller</span>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
