"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Compass,
  Heart,
  HeartOff,
  MapPin,
  Package,
  RefreshCw,
} from "lucide-react";
import {
  RequireAuth,
  useAuthProfile,
} from "@/components/auth/RequireAuth";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { useWishlist } from "@/components/wishlist/WishlistProvider";
import { Button } from "@/components/ui/button";
import { ApiClientError } from "@/lib/api";
import { formatBdt, formatDate } from "@/lib/utils";
import { LISTING_CONDITION_LABELS } from "@/schemas/listing";
import { fetchMyWishlist } from "@/services/users";
import type {
  PaginationMeta,
  Role,
  WishlistListing,
} from "@/types";

const BUYER_ROLES: Role[] = ["user", "seller"];
const PAGE_LIMIT = 12;

interface WishlistResult {
  key: string;
  items: WishlistListing[];
  meta: PaginationMeta;
}

interface WishlistError {
  key: string;
  error: ApiClientError;
}

export default function WishlistPage() {
  return (
    <RequireAuth roles={BUYER_ROLES}>
      <WishlistView />
    </RequireAuth>
  );
}

function WishlistView() {
  const { remove, isPending } = useWishlist();
  const { refresh: refreshProfile } = useAuthProfile();

  const [page, setPage] = useState(1);
  const [reloadToken, setReloadToken] = useState(0);
  const [result, setResult] = useState<WishlistResult | null>(null);
  const [errorState, setErrorState] = useState<WishlistError | null>(null);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const requestIdRef = useRef(0);

  const currentKey = `${page}|${reloadToken}`;

  useEffect(() => {
    const requestId = ++requestIdRef.current;
    const key = `${page}|${reloadToken}`;
    let cancelled = false;

    async function load(): Promise<void> {
      try {
        const response = await fetchMyWishlist({
          page,
          limit: PAGE_LIMIT,
        });
        if (cancelled || requestId !== requestIdRef.current) return;
        const meta: PaginationMeta = response.meta ?? {
          page,
          limit: PAGE_LIMIT,
          total: response.data.length,
          totalPages: 1,
        };
        if (meta.totalPages >= 1 && page > meta.totalPages) {
          setPage(meta.totalPages);
          return;
        }
        setResult({ key, items: response.data, meta });
        setErrorState(null);
      } catch (error) {
        if (cancelled || requestId !== requestIdRef.current) return;
        setErrorState({
          key,
          error:
            error instanceof ApiClientError
              ? error
              : new ApiClientError(
                  500,
                  "UNKNOWN",
                  "Unable to load your wishlist right now."
                ),
        });
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [page, reloadToken]);

  const currentResult = result?.key === currentKey ? result : null;
  const currentError = errorState?.key === currentKey ? errorState : null;
  const loading = !currentResult && !currentError;

  async function handleRemove(item: WishlistListing): Promise<void> {
    if (removingId) return;
    setRemovingId(item.id);
    const removed = await remove(item.id);
    setRemovingId(null);
    if (!removed) return;

    const lastItemOnPage = currentResult?.items.length === 1;
    setResult((previous) => {
      if (!previous || previous.key !== currentKey) return previous;
      const items = previous.items.filter((entry) => entry.id !== item.id);
      const total = Math.max(previous.meta.total - 1, 0);
      const totalPages = Math.max(Math.ceil(total / previous.meta.limit), 1);
      return {
        ...previous,
        items,
        meta: { ...previous.meta, total, totalPages },
      };
    });
    void refreshProfile();

    if (lastItemOnPage && page > 1) {
      setPage((current) => Math.max(current - 1, 1));
    }
  }

  return (
    <>
      <DashboardHeader
        badge={
          <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-rose-700 ring-1 ring-rose-100">
            <Heart className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
            Saved items
          </span>
        }
        title="My Wishlist"
        description="Keep track of pre-owned items you love. Saved listings stay here while they are still available on the marketplace."
        actions={
          <Link
            href="/browse"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 text-sm font-semibold text-foreground transition-colors hover:bg-card-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
          >
            <Compass className="h-4 w-4" aria-hidden="true" />
            Browse listings
          </Link>
        }
      />

      {loading ? <WishlistSkeleton /> : null}

      {currentError ? (
        <div
          role="alert"
          className="rounded-3xl border border-red-200 bg-red-50 p-6"
        >
          <h2 className="text-base font-bold text-red-950">
            We couldn&apos;t load your wishlist
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-red-900">
            {currentError.error.message}
          </p>
          <Button
            variant="outline"
            className="mt-4"
            onClick={() => setReloadToken((token) => token + 1)}
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Try again
          </Button>
        </div>
      ) : null}

      {currentResult && currentResult.items.length === 0 ? (
        <section className="rounded-3xl border border-dashed border-border bg-card p-8 text-center sm:p-12">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
            <Heart className="h-7 w-7" aria-hidden="true" />
          </span>
          <h2 className="mt-5 text-xl font-bold text-foreground">
            Your wishlist is empty
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">
            Tap the heart on any listing to save it for later. Your saved items
            will appear here so you can compare prices and come back when
            you&apos;re ready.
          </p>
          <Link
            href="/browse"
            className="mt-6 inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/30"
          >
            <Compass className="h-4 w-4" aria-hidden="true" />
            Explore listings
          </Link>
        </section>
      ) : null}

      {currentResult && currentResult.items.length > 0 ? (
        <>
          <p className="mb-5 text-sm text-muted" aria-live="polite">
            <span className="font-semibold text-foreground">
              {currentResult.meta.total}
            </span>{" "}
            saved {currentResult.meta.total === 1 ? "item" : "items"} · Page{" "}
            {currentResult.meta.page} of {Math.max(currentResult.meta.totalPages, 1)}
          </p>

          <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {currentResult.items.map((item) => (
              <WishlistCard
                key={item.id}
                item={item}
                removing={removingId === item.id || isPending(item.id)}
                onRemove={() => void handleRemove(item)}
              />
            ))}
          </ul>

          {currentResult.meta.totalPages > 1 ? (
            <nav
              aria-label="Wishlist pagination"
              className="mt-8 flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-border bg-card px-4 py-3 shadow-sm"
            >
              <Button
                variant="outline"
                disabled={page <= 1}
                onClick={() => setPage((current) => Math.max(current - 1, 1))}
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Previous
              </Button>
              <span className="text-sm font-medium text-muted">
                Page {currentResult.meta.page} of{" "}
                {currentResult.meta.totalPages}
              </span>
              <Button
                variant="outline"
                disabled={page >= currentResult.meta.totalPages}
                onClick={() =>
                  setPage((current) =>
                    Math.min(current + 1, currentResult.meta.totalPages)
                  )
                }
              >
                Next
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </nav>
          ) : null}
        </>
      ) : null}
    </>
  );
}

function WishlistCard({
  item,
  removing,
  onRemove,
}: {
  item: WishlistListing;
  removing: boolean;
  onRemove: () => void;
}) {
  const coverImage = item.images[0];
  const locationLabel = item.location?.city
    ? item.location.area
      ? `${item.location.area}, ${item.location.city}`
      : item.location.city
    : "Location not specified";

  return (
    <li>
      <article className="flex h-full flex-col overflow-hidden rounded-3xl border border-border bg-card shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md">
        <Link
          href={`/listings/${encodeURIComponent(item.id)}`}
          aria-label={`View ${item.title}`}
          className="group relative flex aspect-[4/3] items-center justify-center overflow-hidden bg-primary/10 bg-cover bg-center text-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-primary/30"
          style={
            coverImage
              ? { backgroundImage: `url("${coverImage.replace(/"/g, "%22")}")` }
              : undefined
          }
        >
          {!coverImage ? (
            <Package className="h-10 w-10" aria-hidden="true" />
          ) : null}
          <span className="absolute left-3 top-3 rounded-full bg-stone-900/80 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-white backdrop-blur">
            {LISTING_CONDITION_LABELS[item.condition]}
          </span>
          <span className="absolute inset-0 bg-stone-900/0 transition-colors group-hover:bg-stone-900/10" />
        </Link>

        <div className="flex flex-1 flex-col p-5">
          <h2 className="line-clamp-2 text-base font-bold leading-snug text-foreground">
            <Link
              href={`/listings/${encodeURIComponent(item.id)}`}
              className="rounded-sm transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20"
            >
              {item.title}
            </Link>
          </h2>
          <p className="mt-2 text-xl font-extrabold tracking-tight text-foreground">
            {formatBdt(item.price)}
          </p>
          <p className="mt-1.5 inline-flex items-center gap-1 text-xs text-muted">
            <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{locationLabel}</span>
          </p>
          <p className="mt-1 text-xs text-muted">
            Saved {formatDate(item.createdAt)}
          </p>

          <div className="mt-auto flex items-center justify-between gap-2 border-t border-border pt-4">
            <Link
              href={`/listings/${encodeURIComponent(item.id)}`}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2 text-sm font-semibold text-primary transition-colors hover:bg-primary/5 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20"
            >
              View details
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Button
              variant="ghost"
              size="sm"
              loading={removing}
              disabled={removing}
              onClick={onRemove}
              aria-label={`Remove ${item.title} from wishlist`}
              className="text-rose-700 hover:bg-rose-50 hover:text-rose-800"
            >
              {!removing ? (
                <HeartOff className="h-4 w-4" aria-hidden="true" />
              ) : null}
              Remove
            </Button>
          </div>
        </div>
      </article>
    </li>
  );
}

function WishlistSkeleton() {
  return (
    <div role="status" aria-live="polite" aria-label="Loading your wishlist">
      <div className="mb-5 h-4 w-40 animate-pulse rounded-full bg-card-muted" />
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <div
            key={index}
            className="overflow-hidden rounded-3xl border border-border bg-card shadow-sm"
          >
            <div className="aspect-[4/3] animate-pulse bg-card-muted" />
            <div className="space-y-3 p-5">
              <div className="h-5 w-4/5 animate-pulse rounded bg-card-muted" />
              <div className="h-6 w-1/3 animate-pulse rounded bg-card-muted" />
              <div className="h-4 w-2/3 animate-pulse rounded bg-card-muted" />
              <div className="flex justify-between border-t border-border pt-4">
                <div className="h-9 w-28 animate-pulse rounded-lg bg-card-muted" />
                <div className="h-9 w-24 animate-pulse rounded-lg bg-card-muted" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
