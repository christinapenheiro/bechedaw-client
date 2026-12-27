"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Compass,
  MessageSquareQuote,
  Package,
  RefreshCw,
  Star,
} from "lucide-react";
import { ReviewStars } from "@/components/reviews/ReviewStars";
import { Button } from "@/components/ui/button";
import { ApiClientError } from "@/lib/api";
import { formatDate } from "@/lib/utils";
import { fetchMyReviews } from "@/services/reviews";
import type { PaginationMeta, Review } from "@/types";

const PAGE_LIMIT = 10;

export function MyReviewsView() {
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<Review[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | undefined>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiClientError | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const requestIdRef = useRef(0);

  useEffect(() => {
    const requestId = ++requestIdRef.current;
    let cancelled = false;

    async function load(): Promise<void> {
      try {
        const result = await fetchMyReviews({ page, limit: PAGE_LIMIT });
        if (cancelled || requestId !== requestIdRef.current) return;
        setItems(result.items);
        setMeta(result.meta);
        setError(null);
      } catch (err) {
        if (cancelled || requestId !== requestIdRef.current) return;
        setError(
          err instanceof ApiClientError
            ? err
            : new ApiClientError(
                500,
                "UNKNOWN",
                "Unable to load your reviews right now."
              )
        );
      } finally {
        if (!cancelled && requestId === requestIdRef.current) {
          setLoading(false);
        }
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [page, reloadToken]);

  function reload(): void {
    setLoading(true);
    setReloadToken((token) => token + 1);
  }

  function goToPage(next: number): void {
    setLoading(true);
    setPage(next);
  }

  if (loading && items.length === 0) {
    return (
      <div
        role="status"
        aria-live="polite"
        aria-label="Loading your reviews"
        className="space-y-5"
      >
        {Array.from({ length: 3 }).map((_, index) => (
          <div
            key={index}
            className="rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-6"
          >
            <div className="space-y-3">
              <div className="h-4 w-32 animate-pulse rounded bg-card-muted" />
              <div className="h-5 w-2/3 animate-pulse rounded bg-card-muted" />
              <div className="h-4 w-28 animate-pulse rounded bg-card-muted" />
              <div className="h-16 w-full animate-pulse rounded-xl bg-card-muted" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <section
        role="alert"
        className="rounded-3xl border border-red-200 bg-red-50 p-6 sm:p-8"
      >
        <h2 className="text-lg font-bold text-red-950">
          We couldn&apos;t load your reviews
        </h2>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-red-900">
          {error.message}
        </p>
        <Button variant="outline" className="mt-5" onClick={reload}>
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          Try again
        </Button>
      </section>
    );
  }

  if (items.length === 0) {
    return (
      <section className="rounded-3xl border border-dashed border-border bg-card p-8 text-center sm:p-12">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-700">
          <Star className="h-7 w-7" aria-hidden="true" />
        </span>
        <h2 className="mt-5 text-xl font-bold text-foreground">
          No reviews yet
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">
          Once an order is completed by both sides, you can leave a review from
          the order details page. Your reviews will be collected here.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
          <Link
            href="/dashboard/user/orders"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/30"
          >
            <Package className="h-4 w-4" aria-hidden="true" />
            View my orders
          </Link>
          <Link
            href="/browse"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-border bg-card px-5 text-sm font-semibold text-foreground transition-colors hover:bg-card-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
          >
            <Compass className="h-4 w-4" aria-hidden="true" />
            Browse listings
          </Link>
        </div>
      </section>
    );
  }

  return (
    <>
      <p className="mb-5 text-sm text-muted" aria-live="polite">
        <span className="font-semibold text-foreground">
          {meta?.total ?? items.length}
        </span>{" "}
        {(meta?.total ?? items.length) === 1 ? "review" : "reviews"}
        {meta ? ` · Page ${meta.page} of ${Math.max(meta.totalPages, 1)}` : null}
      </p>

      <ul className="space-y-5">
        {items.map((review) => (
          <li key={review.id}>
            <article className="rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-6">
              <div className="flex flex-col gap-4 sm:flex-row">
                <div
                  role="img"
                  aria-label={
                    review.listing
                      ? `${review.listing.title} image`
                      : "Listing image unavailable"
                  }
                  className="flex h-32 w-full shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-border bg-primary/10 bg-cover bg-center text-primary sm:h-24 sm:w-24"
                  style={
                    review.listing?.image
                      ? {
                          backgroundImage: `url("${review.listing.image.replace(/"/g, "%22")}")`,
                        }
                      : undefined
                  }
                >
                  {!review.listing?.image ? (
                    <Package className="h-7 w-7" aria-hidden="true" />
                  ) : null}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
                    <h2 className="line-clamp-2 text-base font-bold text-foreground">
                      {review.listing ? (
                        <Link
                          href={`/listings/${encodeURIComponent(review.listing.id)}`}
                          className="rounded-sm transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20"
                        >
                          {review.listing.title}
                        </Link>
                      ) : (
                        "Purchased item"
                      )}
                    </h2>
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted">
                      <MessageSquareQuote
                        className="h-3.5 w-3.5"
                        aria-hidden="true"
                      />
                      Your review
                    </span>
                  </div>

                  <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
                    <ReviewStars rating={review.rating} />
                    <span className="text-xs text-muted">
                      Reviewed {formatDate(review.createdAt)}
                    </span>
                    {review.orderNumber ? (
                      <span className="text-xs text-muted">
                        Order #{review.orderNumber}
                      </span>
                    ) : null}
                  </div>

                  <p className="mt-3 whitespace-pre-line break-words text-sm leading-relaxed text-foreground">
                    {review.comment}
                  </p>

                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-4">
                    <Link
                      href={`/dashboard/user/orders/${encodeURIComponent(review.orderId)}`}
                      className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-border bg-card px-3.5 text-sm font-semibold text-foreground transition-colors hover:bg-card-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
                    >
                      View order
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                    {review.listing ? (
                      <Link
                        href={`/listings/${encodeURIComponent(review.listing.id)}`}
                        className="inline-flex h-9 items-center justify-center rounded-xl px-3.5 text-sm font-semibold text-primary transition-colors hover:bg-primary/5 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20"
                      >
                        View listing
                      </Link>
                    ) : null}
                  </div>
                </div>
              </div>
            </article>
          </li>
        ))}
      </ul>

      {meta && meta.totalPages > 1 ? (
        <nav
          aria-label="Reviews pagination"
          className="mt-8 flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-border bg-card px-4 py-3 shadow-sm"
        >
          <Button
            variant="outline"
            disabled={page <= 1 || loading}
            onClick={() => goToPage(Math.max(1, page - 1))}
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Previous
          </Button>
          <span className="text-sm font-medium text-muted">
            Page {meta.page} of {meta.totalPages}
          </span>
          <Button
            variant="outline"
            disabled={page >= meta.totalPages || loading}
            onClick={() => goToPage(Math.min(meta.totalPages, page + 1))}
          >
            Next
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </nav>
      ) : null}
    </>
  );
}
