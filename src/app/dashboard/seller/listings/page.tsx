"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Eye,
  MapPin,
  Package,
  Pause,
  Pencil,
  Play,
  PlusCircle,
  RefreshCw,
  Star,
  Trash2,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { Button } from "@/components/ui/button";
import { LoadingPanel } from "@/components/ui/loading-panel";
import { ApiClientError } from "@/lib/api";
import { cn, formatBdt, formatDate } from "@/lib/utils";
import { LISTING_CONDITION_LABELS } from "@/schemas/listing";
import {
  deleteSellerListing,
  fetchSellerListings,
  updateSellerListingStatus,
} from "@/services/listings";
import type {
  ListingApprovalStatus,
  ListingStatus,
  PaginationMeta,
  Role,
  SellerListing,
} from "@/types";

const SELLER_ROLES: Role[] = ["seller"];
const PAGE_LIMIT = 10;

type ApprovalFilter = "all" | ListingApprovalStatus;
type AvailabilityFilter = "all" | ListingStatus;

const APPROVAL_FILTERS: { value: ApprovalFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "pending", label: "Pending review" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
];

const AVAILABILITY_FILTERS: { value: AvailabilityFilter; label: string }[] = [
  { value: "all", label: "Any availability" },
  { value: "active", label: "Active" },
  { value: "pending", label: "Paused" },
  { value: "sold", label: "Sold" },
];

const APPROVAL_BADGE_STYLES: Record<
  ListingApprovalStatus,
  { label: string; className: string; icon: typeof Clock }
> = {
  pending: {
    label: "Pending review",
    className: "bg-amber-100 text-amber-800 ring-amber-200",
    icon: Clock,
  },
  approved: {
    label: "Approved",
    className: "bg-emerald-100 text-emerald-800 ring-emerald-200",
    icon: CheckCircle2,
  },
  rejected: {
    label: "Rejected",
    className: "bg-red-100 text-red-800 ring-red-200",
    icon: XCircle,
  },
};

const AVAILABILITY_BADGE_STYLES: Record<
  ListingStatus,
  { label: string; className: string; icon: typeof Clock }
> = {
  active: {
    label: "Active",
    className: "bg-primary/10 text-primary ring-primary/20",
    icon: CheckCircle2,
  },
  pending: {
    label: "Paused",
    className: "bg-stone-100 text-stone-700 ring-stone-200",
    icon: Pause,
  },
  sold: {
    label: "Sold",
    className: "bg-stone-900 text-white ring-stone-900/10",
    icon: Package,
  },
};

export default function SellerListingsPage() {
  return (
    <RequireAuth roles={SELLER_ROLES} requireApprovedSeller>
      <SellerListings />
    </RequireAuth>
  );
}

function ApprovalBadge({ status }: { status: ListingApprovalStatus }) {
  const config = APPROVAL_BADGE_STYLES[status];
  const Icon = config.icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${config.className}`}
    >
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      {config.label}
    </span>
  );
}

function AvailabilityBadge({ status }: { status: ListingStatus }) {
  const config = AVAILABILITY_BADGE_STYLES[status];
  const Icon = config.icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${config.className}`}
    >
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      {config.label}
    </span>
  );
}

function SellerListings() {
  const [approvalFilter, setApprovalFilter] = useState<ApprovalFilter>("all");
  const [availabilityFilter, setAvailabilityFilter] =
    useState<AvailabilityFilter>("all");
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<SellerListing[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | undefined>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiClientError | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  const [processingAction, setProcessingAction] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const requestIdRef = useRef(0);

  useEffect(() => {
    const requestId = ++requestIdRef.current;
    let cancelled = false;

    async function load(): Promise<void> {
      try {
        const result = await fetchSellerListings({
          approvalStatus:
            approvalFilter === "all" ? undefined : approvalFilter,
          status: availabilityFilter === "all" ? undefined : availabilityFilter,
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
            : new ApiClientError(500, "UNKNOWN", "Unable to load your listings.")
        );
      } finally {
        if (!cancelled && requestId === requestIdRef.current) setLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [approvalFilter, availabilityFilter, page, reloadToken]);

  function reload() {
    setLoading(true);
    setReloadToken((token) => token + 1);
  }

  function handleApprovalFilterChange(next: ApprovalFilter) {
    if (next === approvalFilter) return;
    setLoading(true);
    setApprovalFilter(next);
    setPage(1);
    setConfirmDeleteId(null);
  }

  function handleAvailabilityFilterChange(next: AvailabilityFilter) {
    if (next === availabilityFilter) return;
    setLoading(true);
    setAvailabilityFilter(next);
    setPage(1);
    setConfirmDeleteId(null);
  }

  async function handleStatusChange(listing: SellerListing, nextStatus: ListingStatus) {
    const actionKey = `${listing.id}:status:${nextStatus}`;
    setProcessingAction(actionKey);
    try {
      await updateSellerListingStatus(listing.id, nextStatus);
      toast.success(
        nextStatus === "active"
          ? `"${listing.title}" is now active.`
          : nextStatus === "pending"
            ? `"${listing.title}" has been paused.`
            : `"${listing.title}" is marked as sold.`
      );
      reload();
    } catch (err) {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : "Could not update the listing status. Please try again."
      );
    } finally {
      setProcessingAction(null);
    }
  }

  async function handleDelete(listing: SellerListing) {
    const actionKey = `${listing.id}:delete`;
    setProcessingAction(actionKey);
    try {
      await deleteSellerListing(listing.id);
      toast.success(`"${listing.title}" was removed.`);
      setConfirmDeleteId(null);
      if (items.length === 1 && page > 1) {
        setLoading(true);
        setPage((current) => current - 1);
      } else {
        reload();
      }
    } catch (err) {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : "Could not remove the listing. Please try again."
      );
    } finally {
      setProcessingAction(null);
    }
  }

  return (
    <>
      <DashboardHeader
        title="My listings"
        description="Create listings, track moderation decisions, and manage availability."
        actions={
          <>
            <Link
              href="/dashboard/seller"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 text-sm font-semibold text-foreground transition-colors hover:bg-card-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Seller dashboard
            </Link>
            <Link
              href="/dashboard/seller/listings/create"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/30"
            >
              <PlusCircle className="h-4 w-4" aria-hidden="true" />
              Create listing
            </Link>
          </>
        }
      />

      <div className="mb-6 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          {APPROVAL_FILTERS.map((filter) => (
            <button
              key={filter.value}
              type="button"
              onClick={() => handleApprovalFilterChange(filter.value)}
              aria-pressed={approvalFilter === filter.value}
              className={cn(
                "h-10 rounded-xl border px-4 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25",
                approvalFilter === filter.value
                  ? "border-primary bg-primary text-primary-foreground shadow-sm"
                  : "border-border bg-card text-foreground hover:bg-card-muted"
              )}
            >
              {filter.label}
            </button>
          ))}
          <Button
            variant="ghost"
            className="ml-auto"
            loading={loading && items.length > 0}
            onClick={reload}
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Refresh
          </Button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {AVAILABILITY_FILTERS.map((filter) => (
            <button
              key={filter.value}
              type="button"
              onClick={() => handleAvailabilityFilterChange(filter.value)}
              aria-pressed={availabilityFilter === filter.value}
              className={cn(
                "h-9 rounded-full border px-3.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25",
                availabilityFilter === filter.value
                  ? "border-stone-900 bg-stone-900 text-white"
                  : "border-border bg-card text-stone-700 hover:bg-card-muted"
              )}
            >
              {filter.label}
            </button>
          ))}
        </div>
      </div>

      {loading && items.length === 0 ? (
        <LoadingPanel label="Loading your listings…" withSkeleton />
      ) : error ? (
        <section className="rounded-3xl border border-red-200 bg-red-50 p-6 sm:p-8">
          <h2 className="text-lg font-bold text-red-950">
            We couldn&apos;t load your listings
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
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-card-muted text-stone-600">
            <Package className="h-6 w-6" aria-hidden="true" />
          </span>
          <h2 className="mt-4 text-lg font-bold text-foreground">
            {approvalFilter === "all" && availabilityFilter === "all"
              ? "No listings yet"
              : "No listings match these filters"}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">
            {approvalFilter === "all" && availabilityFilter === "all"
              ? "Create your first listing to get started. An admin will review it before it appears publicly."
              : "Try choosing different approval or availability filters."}
          </p>
          {approvalFilter === "all" && availabilityFilter === "all" ? (
            <Link
              href="/dashboard/seller/listings/create"
              className="mt-5 inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/30"
            >
              <PlusCircle className="h-4 w-4" aria-hidden="true" />
              Create listing
            </Link>
          ) : null}
        </section>
      ) : (
        <ul className="space-y-5">
          {items.map((listing) => {
            const coverImage = listing.images[0];
            const isBusy = processingAction?.startsWith(`${listing.id}:`) ?? false;
            const isConfirmingDelete = confirmDeleteId === listing.id;
            const locationLabel = listing.location.area
              ? `${listing.location.area}, ${listing.location.city}`
              : listing.location.city;

            return (
              <li
                key={listing.id}
                className="rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-6"
              >
                <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
                  <div
                    role="img"
                    aria-label={`${listing.title} cover image`}
                    className="flex h-36 w-full shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-border bg-primary/10 bg-cover bg-center text-primary sm:h-28 sm:w-36"
                    style={
                      coverImage
                        ? {
                            backgroundImage: `url("${coverImage.replace(/"/g, "%22")}")`,
                          }
                        : undefined
                    }
                  >
                    {!coverImage ? (
                      <Package className="h-8 w-8" aria-hidden="true" />
                    ) : null}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="text-base font-bold text-foreground">
                            {listing.title}
                          </h2>
                          {listing.isFeatured ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-accent-soft px-2.5 py-1 text-xs font-semibold text-amber-800 ring-1 ring-amber-200">
                              <Star className="h-3.5 w-3.5" aria-hidden="true" />
                              Featured
                            </span>
                          ) : null}
                        </div>
                        <p className="mt-1 text-sm text-muted">
                          {listing.category?.name ?? "Uncategorised"} ·{" "}
                          {LISTING_CONDITION_LABELS[listing.condition]} · Qty{" "}
                          {listing.quantity}
                        </p>
                      </div>
                      <p className="text-lg font-extrabold text-foreground">
                        {formatBdt(listing.price)}
                      </p>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <ApprovalBadge status={listing.approvalStatus} />
                      <AvailabilityBadge status={listing.status} />
                    </div>

                    <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                        {locationLabel}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        {listing.views} {listing.views === 1 ? "view" : "views"}
                      </span>
                      <span>Listed {formatDate(listing.createdAt)}</span>
                    </p>

                    {listing.approvalStatus === "rejected" &&
                    listing.rejectionReason ? (
                      <div className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm leading-relaxed text-red-900">
                        <span className="font-semibold">Rejection reason:</span>{" "}
                        {listing.rejectionReason}
                      </div>
                    ) : null}

                    <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-4">
                      <Link
                        href={`/dashboard/seller/listings/${encodeURIComponent(listing.id)}/edit`}
                        className="inline-flex h-9 items-center justify-center gap-2 rounded-xl border border-border bg-card px-3.5 text-sm font-semibold text-foreground transition-colors hover:bg-card-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
                      >
                        <Pencil className="h-4 w-4" aria-hidden="true" />
                        Edit
                      </Link>

                      {listing.status === "active" ? (
                        <Button
                          size="sm"
                          variant="outline"
                          loading={
                            processingAction === `${listing.id}:status:pending`
                          }
                          disabled={isBusy}
                          onClick={() =>
                            void handleStatusChange(listing, "pending")
                          }
                        >
                          <Pause className="h-4 w-4" aria-hidden="true" />
                          Pause
                        </Button>
                      ) : null}

                      {listing.status !== "sold" ? (
                        <Button
                          size="sm"
                          variant="outline"
                          loading={
                            processingAction === `${listing.id}:status:sold`
                          }
                          disabled={isBusy}
                          onClick={() => void handleStatusChange(listing, "sold")}
                        >
                          <Package className="h-4 w-4" aria-hidden="true" />
                          Mark as sold
                        </Button>
                      ) : null}

                      {listing.status !== "active" ? (
                        <Button
                          size="sm"
                          variant="outline"
                          loading={
                            processingAction === `${listing.id}:status:active`
                          }
                          disabled={isBusy}
                          onClick={() =>
                            void handleStatusChange(listing, "active")
                          }
                        >
                          <Play className="h-4 w-4" aria-hidden="true" />
                          {listing.status === "sold" ? "Relist" : "Activate"}
                        </Button>
                      ) : null}

                      <Button
                        size="sm"
                        variant="outline"
                        className="ml-auto text-danger"
                        disabled={isBusy}
                        onClick={() =>
                          setConfirmDeleteId(
                            isConfirmingDelete ? null : listing.id
                          )
                        }
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                        Delete
                      </Button>
                    </div>

                    {isConfirmingDelete ? (
                      <div className="mt-3 rounded-2xl border border-red-200 bg-red-50 p-4">
                        <p className="text-sm font-medium text-red-950">
                          Remove &quot;{listing.title}&quot;? The listing will be
                          archived and hidden from buyers. Existing order history
                          is preserved.
                        </p>
                        <div className="mt-3 flex flex-wrap gap-2">
                          <Button
                            size="sm"
                            variant="danger"
                            loading={processingAction === `${listing.id}:delete`}
                            disabled={isBusy}
                            onClick={() => void handleDelete(listing)}
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                            Confirm delete
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={
                              processingAction === `${listing.id}:delete`
                            }
                            onClick={() => setConfirmDeleteId(null)}
                          >
                            Cancel
                          </Button>
                        </div>
                      </div>
                    ) : null}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {meta && meta.totalPages > 1 ? (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-3 text-sm">
          <p className="text-muted">
            Page {meta.page} of {meta.totalPages} · {meta.total}{" "}
            {meta.total === 1 ? "listing" : "listings"}
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1 || loading}
              onClick={() => {
                setLoading(true);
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
                setPage((current) => current + 1);
              }}
            >
              Next
            </Button>
          </div>
        </div>
      ) : null}
    </>
  );
}
