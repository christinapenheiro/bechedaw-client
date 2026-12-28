"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  ArrowLeft,
  MessageSquareQuote,
  RefreshCw,
  Search,
  ShieldCheck,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { ReviewStars } from "@/components/reviews/ReviewStars";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LoadingPanel } from "@/components/ui/loading-panel";
import { ApiClientError } from "@/lib/api";
import { formatDate, getInitials } from "@/lib/utils";
import { OBJECT_ID_PATTERN } from "@/schemas/admin";
import { deleteAdminReview, fetchAdminReviews } from "@/services/reviews";
import type { PaginationMeta, Review, Role } from "@/types";

const ADMIN_ROLES: Role[] = ["admin"];
const PAGE_LIMIT = 10;

type RatingFilter = "all" | "1" | "2" | "3" | "4" | "5";

interface AppliedFilters {
  sellerId?: string;
  rating?: number;
}

const EMPTY_APPLIED: AppliedFilters = {};

export default function AdminReviewsPage() {
  return (
    <RequireAuth roles={ADMIN_ROLES}>
      <AdminReviews />
    </RequireAuth>
  );
}

function AdminReviews() {
  const [sellerIdInput, setSellerIdInput] = useState("");
  const [ratingFilter, setRatingFilter] = useState<RatingFilter>("all");
  const [filterError, setFilterError] = useState<string | null>(null);
  const [applied, setApplied] = useState<AppliedFilters>(EMPTY_APPLIED);

  const [page, setPage] = useState(1);
  const [items, setItems] = useState<Review[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | undefined>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiClientError | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [processingId, setProcessingId] = useState<string | null>(null);

  const requestIdRef = useRef(0);

  useEffect(() => {
    const requestId = ++requestIdRef.current;
    let cancelled = false;

    async function load(): Promise<void> {
      try {
        const result = await fetchAdminReviews({
          sellerId: applied.sellerId,
          rating: applied.rating,
          page,
          limit: PAGE_LIMIT,
        });
        if (cancelled || requestId !== requestIdRef.current) return;
        setItems(result.items);
        setMeta(result.meta);
        setError(null);
      } catch (err) {
        if (cancelled || requestId !== requestIdRef.current) return;
        setError(
          err instanceof ApiClientError
            ? err
            : new ApiClientError(500, "UNKNOWN", "Unable to load reviews.")
        );
      } finally {
        if (!cancelled && requestId === requestIdRef.current) setLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [applied, page, reloadToken]);

  function reload() {
    setLoading(true);
    setReloadToken((token) => token + 1);
  }

  function clearDeletePanel() {
    setDeletingId(null);
    setDeleteError(null);
  }

  function handleApplyFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const sellerId = sellerIdInput.trim();
    if (sellerId && !OBJECT_ID_PATTERN.test(sellerId)) {
      setFilterError(
        "Seller ID must be a 24-character hexadecimal account ID."
      );
      return;
    }
    setFilterError(null);
    clearDeletePanel();
    setLoading(true);
    setPage(1);
    setApplied({
      sellerId: sellerId || undefined,
      rating: ratingFilter === "all" ? undefined : Number(ratingFilter),
    });
  }

  function resetFilters() {
    setSellerIdInput("");
    setRatingFilter("all");
    setFilterError(null);
    clearDeletePanel();
    setLoading(true);
    setPage(1);
    setApplied(EMPTY_APPLIED);
  }

  async function handleDelete(review: Review) {
    setProcessingId(review.id);
    setDeleteError(null);
    try {
      await deleteAdminReview(review.id);
      toast.success(
        `Deleted review by ${review.reviewer?.name ?? "buyer"}. The seller's rating was recalculated.`
      );
      clearDeletePanel();
      if (items.length === 1 && page > 1) {
        setLoading(true);
        setPage((current) => current - 1);
      } else {
        reload();
      }
    } catch (err) {
      const message =
        err instanceof ApiClientError
          ? err.message
          : "Could not delete this review. Please try again.";
      setDeleteError(message);
      toast.error(message);
    } finally {
      setProcessingId(null);
    }
  }

  const hasActiveFilters =
    Boolean(applied.sellerId) || applied.rating !== undefined;

  return (
    <>
      <DashboardHeader
        badge={
          <span className="inline-flex items-center gap-1.5 rounded-full bg-stone-900 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-white">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Administrator
          </span>
        }
        title="Review moderation"
        description="Inspect seller reviews by rating or seller account and delete abusive or fraudulent reviews. Deleting a review recalculates the seller's trust score."
        actions={
          <Link
            href="/dashboard/admin"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 text-sm font-semibold text-foreground transition-colors hover:bg-card-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Admin dashboard
          </Link>
        }
      />

      <form
        onSubmit={handleApplyFilters}
        className="mb-6 space-y-4 rounded-3xl border border-border bg-card p-4 shadow-sm sm:p-5"
      >
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_200px]">
          <label className="block text-xs font-semibold uppercase tracking-wider text-muted">
            Seller account ID
            <Input
              value={sellerIdInput}
              onChange={(event) => {
                setSellerIdInput(event.target.value);
                if (filterError) setFilterError(null);
              }}
              placeholder="24-character seller account ID (optional)"
              invalid={Boolean(filterError)}
              className="mt-1.5 font-mono text-xs"
            />
          </label>
          <label className="block text-xs font-semibold uppercase tracking-wider text-muted">
            Rating
            <select
              value={ratingFilter}
              onChange={(event) =>
                setRatingFilter(event.target.value as RatingFilter)
              }
              className="mt-1.5 h-11 w-full rounded-xl border border-border bg-card px-3 text-sm font-medium normal-case tracking-normal text-foreground shadow-sm focus-visible:border-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/15"
            >
              <option value="all">Any rating</option>
              <option value="5">5 stars</option>
              <option value="4">4 stars</option>
              <option value="3">3 stars</option>
              <option value="2">2 stars</option>
              <option value="1">1 star</option>
            </select>
          </label>
        </div>

        {filterError ? (
          <p role="alert" className="text-sm text-danger">
            {filterError}
          </p>
        ) : null}

        <div className="flex flex-wrap items-center gap-2">
          <Button type="submit">
            <Search className="h-4 w-4" aria-hidden="true" />
            Apply filters
          </Button>
          {hasActiveFilters ||
          sellerIdInput ||
          ratingFilter !== "all" ? (
            <Button type="button" variant="outline" onClick={resetFilters}>
              <X className="h-4 w-4" aria-hidden="true" />
              Reset filters
            </Button>
          ) : null}
          <Button
            type="button"
            variant="ghost"
            className="ml-auto"
            loading={loading && items.length > 0}
            onClick={reload}
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Refresh
          </Button>
        </div>
      </form>

      {loading && items.length === 0 ? (
        <LoadingPanel label="Loading reviews..." withSkeleton />
      ) : error ? (
        <section
          role="alert"
          className="rounded-3xl border border-red-200 bg-red-50 p-6 sm:p-8"
        >
          <h2 className="text-lg font-bold text-red-950">
            We couldn&apos;t load reviews
          </h2>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-red-900">
            {error.message}
          </p>
          <Button variant="outline" className="mt-5" onClick={reload}>
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Try again
          </Button>
        </section>
      ) : items.length === 0 ? (
        <section className="rounded-3xl border border-dashed border-border bg-card/70 p-8 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-700">
            <Star className="h-6 w-6" aria-hidden="true" />
          </span>
          <h2 className="mt-4 text-lg font-bold text-foreground">
            No reviews found
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">
            {hasActiveFilters
              ? "No reviews match these filters right now. Try clearing or changing the rating or seller account ID."
              : "Reviews written on completed orders will appear here once buyers submit them."}
          </p>
          {hasActiveFilters ? (
            <Button
              variant="outline"
              className="mt-5"
              onClick={resetFilters}
            >
              Reset filters
            </Button>
          ) : null}
        </section>
      ) : (
        <ul className="space-y-5">
          {items.map((review) => {
            const isDeleting = deletingId === review.id;
            const isProcessing = processingId === review.id;
            const reviewerName = review.reviewer?.name ?? "Buyer";
            const reviewerImage = review.reviewer?.image ?? null;

            return (
              <li
                key={review.id}
                className="rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex min-w-0 items-start gap-3">
                    <ReviewerAvatar name={reviewerName} image={reviewerImage} />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base font-bold text-foreground">
                          {reviewerName}
                        </h2>
                        <ReviewStars rating={review.rating} />
                      </div>
                      <p className="mt-0.5 text-xs text-muted">
                        Reviewed {formatDate(review.createdAt)}
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-danger"
                    disabled={isProcessing}
                    onClick={() => {
                      if (isDeleting) {
                        clearDeletePanel();
                      } else {
                        clearDeletePanel();
                        setDeletingId(review.id);
                      }
                    }}
                  >
                    {isDeleting ? (
                      <X className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    )}
                    {isDeleting ? "Cancel" : "Delete review"}
                  </Button>
                </div>

                <p className="mt-4 whitespace-pre-line rounded-2xl border border-border bg-card-muted/40 p-4 text-sm leading-relaxed text-foreground">
                  {review.comment}
                </p>

                <div className="mt-4 grid gap-3 rounded-2xl border border-border bg-card-muted/40 p-4 text-xs sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <p className="font-semibold uppercase tracking-wider text-muted">
                      Listing
                    </p>
                    <p className="mt-1 break-words font-medium text-foreground">
                      {review.listing?.title ?? "Listing unavailable"}
                    </p>
                  </div>
                  <div>
                    <p className="font-semibold uppercase tracking-wider text-muted">
                      Order
                    </p>
                    <p className="mt-1">
                      <Link
                        href={`/dashboard/admin/orders/${review.orderId}`}
                        className="font-semibold text-primary underline-offset-4 hover:underline"
                      >
                        {review.orderNumber
                          ? `Order #${review.orderNumber}`
                          : "View order"}
                      </Link>
                    </p>
                  </div>
                  <div>
                    <p className="font-semibold uppercase tracking-wider text-muted">
                      Seller account
                    </p>
                    <p className="mt-1 break-all font-mono text-[11px] text-foreground">
                      {review.sellerId}
                    </p>
                  </div>
                  <div>
                    <p className="font-semibold uppercase tracking-wider text-muted">
                      Review ID
                    </p>
                    <p className="mt-1 break-all font-mono text-[11px] text-foreground">
                      {review.id}
                    </p>
                  </div>
                </div>

                {isDeleting ? (
                  <div className="mt-4 rounded-2xl border border-red-200 bg-red-50 p-4">
                    <p className="text-sm font-medium text-red-950">
                      Delete this review? The content is removed permanently and
                      the seller&apos;s rating average and count are recalculated.
                      This is a high-impact moderation action and cannot be
                      undone.
                    </p>
                    {deleteError ? (
                      <p
                        role="alert"
                        className="mt-2 rounded-xl border border-red-200 bg-red-100 p-2.5 text-sm text-red-900"
                      >
                        {deleteError}
                      </p>
                    ) : null}
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        variant="danger"
                        loading={isProcessing}
                        onClick={() => void handleDelete(review)}
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                        {isProcessing
                          ? "Deleting..."
                          : "Confirm review deletion"}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={isProcessing}
                        onClick={clearDeletePanel}
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}

      {meta && meta.totalPages > 1 ? (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-3 text-sm">
          <p className="text-muted">
            Page {meta.page} of {meta.totalPages} - {meta.total}{" "}
            {meta.total === 1 ? "review" : "reviews"}
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1 || loading}
              onClick={() => {
                setLoading(true);
                clearDeletePanel();
                setPage((current) => Math.max(1, current - 1));
              }}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= meta.totalPages || loading}
              onClick={() => {
                setLoading(true);
                clearDeletePanel();
                setPage((current) => current + 1);
              }}
            >
              Next
            </Button>
          </div>
        </div>
      ) : null}

      {items.length > 0 ? (
        <p className="mt-4 flex items-center gap-1.5 text-xs text-muted">
          <MessageSquareQuote className="h-3.5 w-3.5" aria-hidden="true" />
          Showing {items.length} of {meta?.total ?? items.length} matching{" "}
          {(meta?.total ?? items.length) === 1 ? "review" : "reviews"}.
        </p>
      ) : null}
    </>
  );
}

function ReviewerAvatar({
  name,
  image,
}: {
  name: string;
  image: string | null;
}) {
  if (image) {
    return (
      <span
        role="img"
        aria-label={`${name} avatar`}
        className="h-10 w-10 shrink-0 rounded-full bg-cover bg-center ring-1 ring-border"
        style={{ backgroundImage: `url("${image.replace(/"/g, "%22")}")` }}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-bold text-primary"
    >
      {getInitials(name)}
    </span>
  );
}
