"use client";

import Link from "next/link";
import { MapPin, Package } from "lucide-react";
import { formatBdt } from "@/lib/utils";
import { LISTING_CONDITION_LABELS } from "@/schemas/listing";
import type { AssistantListingCard } from "@/types";

interface AssistantListingCardItemProps {
  listing: AssistantListingCard;
  onNavigate?: () => void;
}

/**
 * Compact public listing card rendered inside assistant replies. Links to the
 * real listing detail page; only safe public fields are displayed.
 */
export function AssistantListingCardItem({
  listing,
  onNavigate,
}: AssistantListingCardItemProps) {
  const locationLabel = listing.location.area
    ? `${listing.location.area}, ${listing.location.city}`
    : listing.location.city;

  return (
    <li>
      <Link
        href={`/listings/${encodeURIComponent(listing.id)}`}
        onClick={onNavigate}
        className="group flex gap-3 rounded-2xl border border-border bg-card p-2 transition-colors hover:border-primary/40 hover:bg-primary/[0.03] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20"
      >
        <span
          aria-hidden="true"
          className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-primary/10 bg-cover bg-center text-primary"
          style={
            listing.image
              ? {
                  backgroundImage: `url("${listing.image.replace(/"/g, "%22")}")`,
                }
              : undefined
          }
        >
          {!listing.image ? <Package className="h-5 w-5" /> : null}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block line-clamp-2 text-xs font-semibold leading-snug text-foreground group-hover:text-primary">
            {listing.title}
          </span>
          <span className="mt-0.5 block text-sm font-extrabold text-foreground">
            {formatBdt(listing.price)}
          </span>
          <span className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-muted">
            <span>{LISTING_CONDITION_LABELS[listing.condition]}</span>
            {listing.categoryName ? (
              <>
                <span aria-hidden="true">·</span>
                <span>{listing.categoryName}</span>
              </>
            ) : null}
            {locationLabel ? (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-0.5">
                  <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
                  <span className="truncate">{locationLabel}</span>
                </span>
              </>
            ) : null}
          </span>
        </span>
      </Link>
    </li>
  );
}
