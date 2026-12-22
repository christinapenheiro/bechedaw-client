"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Eye,
  MapPin,
  Package,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Star,
  Trash2,
  X,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { Button } from "@/components/ui/button";
import { LoadingPanel } from "@/components/ui/loading-panel";
import { Textarea } from "@/components/ui/textarea";
import { ApiClientError } from "@/lib/api";
import { cn, formatBdt, formatDate } from "@/lib/utils";
import { LISTING_CONDITION_LABELS } from "@/schemas/listing";
import {
  adminDeleteListing,
  fetchAdminListings,
  moderateListing,
  setListingFeatured,
} from "@/services/listings";
import type {
  AdminListing,
  ListingApprovalStatus,
  ListingStatus,
  PaginationMeta,
  Role,
} from "@/types";

const ADMIN_ROLES: Role[] = ["admin"];
const PAGE_LIMIT = 10;

type ApprovalFilter = "all" | ListingApprovalStatus;
type StatusFilter = "all" | ListingStatus;
type FeaturedFilter = "all" | "true" | "false";

const APPROVAL_FILTERS: { value: ApprovalFilter; label: string }[] = [
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
  { value: "all", label: "All" },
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

const STATUS_BADGE_STYLES: Record<
  ListingStatus,
  { label: string; className: string }
> = {
  active: { label: "Active", className: "bg-primary/10 text-primary ring-primary/20" },
  pending: { label: "Paused", className: "bg-stone-100 text-stone-700 ring-stone-200" },
  sold: { label: "Sold", className: "bg-stone-900 text-white ring-stone-900/10" },
};

export default function AdminListingsPage() {
  return (
    <RequireAuth roles={ADMIN_ROLES}>
      <AdminListings />
    </RequireAuth>
  );
}

function AdminListings() {
  const [approvalFilter, setApprovalFilter] = useState<ApprovalFilter>("pending");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [featuredFilter, setFeaturedFilter] = useState<FeaturedFilter>("all");
  const [searchInput, setSearchInput] = useState("");
  const [appliedQuery, setAppliedQuery] = useState("");
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<AdminListing[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | undefined>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiClientError | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  const [processingAction, setProcessingAction] = useState<string | null>(null);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [rejectError, setRejectError] = useState<string | null>(null);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [removeReason, setRemoveReason] = useState("");
  const [removeError, setRemoveError] = useState<string | null>(null);

  const requestIdRef = useRef(0);

  useEffect(() => {
    const requestId = ++requestIdRef.current;
    let cancelled = false;

    async function load(): Promise<void> {
      try {
        const result = await fetchAdminListings({
          q: appliedQuery || undefined,
          approvalStatus:
            approvalFilter === "all" ? undefined : approvalFilter,
          status: statusFilter === "all" ? undefined : statusFilter,
          isFeatured:
            featuredFilter === "all" ? undefined : featuredFilter === "true",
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
            : new ApiClientError(500, "UNKNOWN", "Unable to load listings.")
        );
      } finally {
        if (!cancelled && requestId === requestIdRef.current) setLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [approvalFilter, statusFilter, featuredFilter, appliedQuery, page, reloadToken]);

  function clearPanels() {
    setRejectingId(null);
    setRejectReason("");
    setRejectError(null);
    setRemovingId(null);
    setRemoveReason("");
    setRemoveError(null);
  }

  function reload() {
    setLoading(true);
    setReloadToken((token) => token + 1);
  }

  function resetForFilterChange() {
    setLoading(true);
    setPage(1);
    clearPanels();
  }

  function handleApprovalFilterChange(next: ApprovalFilter) {
    if (next === approvalFilter) return;
    setApprovalFilter(next);
    resetForFilterChange();
  }

  function handleStatusFilterChange(next: StatusFilter) {
    if (next === statusFilter) return;
    setStatusFilter(next);
    resetForFilterChange();
  }

  function handleFeaturedFilterChange(next: FeaturedFilter) {
    if (next === featuredFilter) return;
    setFeaturedFilter(next);
    resetForFilterChange();
  }

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = searchInput.trim();
    if (trimmed === appliedQuery && page === 1) {
      reload();
      return;
    }
    setSearchInput(trimmed);
    setAppliedQuery(trimmed);
    resetForFilterChange();
  }

  function clearSearch() {
    if (!searchInput && !appliedQuery) return;
    setSearchInput("");
    setAppliedQuery("");
    resetForFilterChange();
  }

  function afterMutation(leavesView: boolean) {
    clearPanels();
    if (leavesView && items.length === 1 && page > 1) {
      setLoading(true);
      setPage((current) => current - 1);
    } else {
      reload();
    }
  }

  async function handleApprove(listing: AdminListing) {
    const actionKey = `${listing.id}:approve`;
    setProcessingAction(actionKey);
    try {
      await moderateListing(listing.id, { approvalStatus: "approved" });
      toast.success(`Approved "${listing.title}".`);
      afterMutation(approvalFilter !== "all" && approvalFilter !== "approved");
    } catch (err) {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : "Could not approve this listing. Please try again."
      );
    } finally {
      setProcessingAction(null);
    }
  }

  async function handleReject(listing: AdminListing) {
    const reason = rejectReason.trim();
    if (reason.length < 3) {
      setRejectError("Please provide a rejection reason (at least 3 characters).");
      return;
    }
    setRejectError(null);
    const actionKey = `${listing.id}:reject`;
    setProcessingAction(actionKey);
    try {
      await moderateListing(listing.id, {
        approvalStatus: "rejected",
        rejectionReason: reason,
      });
      toast.success(`Rejected "${listing.title}".`);
      afterMutation(approvalFilter !== "all" && approvalFilter !== "rejected");
    } catch (err) {
      const message =
        err instanceof ApiClientError
          ? err.message
          : "Could not reject this listing. Please try again.";
      setRejectError(message);
      toast.error(message);
    } finally {
      setProcessingAction(null);
    }
  }

  async function handleToggleFeatured(listing: AdminListing) {
    const nextValue = !listing.isFeatured;
    const actionKey = `${listing.id}:feature`;
    setProcessingAction(actionKey);
    try {
      await setListingFeatured(listing.id, nextValue);
      toast.success(
        nextValue
          ? `"${listing.title}" is now featured.`
          : `"${listing.title}" is no longer featured.`
      );
      afterMutation(featuredFilter !== "all");
    } catch (err) {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : "Could not update featured status. Please try again."
      );
    } finally {
      setProcessingAction(null);
    }
  }

  async function handleRemove(listing: AdminListing) {
    const reason = removeReason.trim();
    if (reason.length > 0 && reason.length < 3) {
      setRemoveError("Reason must be at least 3 characters, or leave it blank.");
      return;
    }
    setRemoveError(null);
    const actionKey = `${listing.id}:remove`;
    setProcessingAction(actionKey);
    try {
      await adminDeleteListing(listing.id, reason || undefined);
      toast.success(`Removed "${listing.title}".`);
      afterMutation(true);
    } catch (err) {
      const message =
        err instanceof ApiClientError
          ? err.message
          : "Could not remove this listing. Please try again.";
      setRemoveError(message);
      toast.error(message);
    } finally {
      setProcessingAction(null);
    }
  }

  const hasActiveFilters =
    approvalFilter !== "all" ||
    statusFilter !== "all" ||
    featuredFilter !== "all" ||
    Boolean(appliedQuery);

  return (
    <>
      <DashboardHeader
        badge={
          <span className="inline-flex items-center gap-1.5 rounded-full bg-stone-900 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-white">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Administrator
          </span>
        }
        title="Listing moderation"
        description="Review submitted listings, approve or reject them with reasons, feature approved items, and remove inappropriate content."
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

      <div className="mb-6 space-y-4 rounded-3xl border border-border bg-card p-4 shadow-sm sm:p-5">
        <form
          role="search"
          onSubmit={handleSearchSubmit}
          className="flex flex-col gap-2 sm:flex-row"
        >
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <label htmlFor="admin-listing-search" className="sr-only">
              Search listings
            </label>
            <input
              id="admin-listing-search"
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search listing title or description…"
              className="h-11 w-full rounded-xl border border-border bg-card pl-9 pr-3 text-sm text-foreground shadow-sm placeholder:text-muted/70 focus-visible:border-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/15"
            />
          </div>
          <div className="flex gap-2">
            <Button type="submit" variant="outline">
              <Search className="h-4 w-4" aria-hidden="true" />
              Search
            </Button>
            {searchInput || appliedQuery ? (
              <Button type="button" variant="ghost" onClick={clearSearch}>
                <X className="h-4 w-4" aria-hidden="true" />
                Clear
              </Button>
            ) : null}
          </div>
        </form>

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

        <div className="flex flex-wrap items-center gap-x-5 gap-y-3 border-t border-border pt-4">
          <label className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted">
            Availability
            <select
              value={statusFilter}
              onChange={(event) =>
                handleStatusFilterChange(event.target.value as StatusFilter)
              }
              className="h-9 rounded-xl border border-border bg-card px-3 text-xs font-semibold normal-case tracking-normal text-foreground focus-visible:border-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/15"
            >
              <option value="all">Any status</option>
              <option value="active">Active</option>
              <option value="pending">Paused</option>
              <option value="sold">Sold</option>
            </select>
          </label>
          <label className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted">
            Featured
            <select
              value={featuredFilter}
              onChange={(event) =>
                handleFeaturedFilterChange(event.target.value as FeaturedFilter)
              }
              className="h-9 rounded-xl border border-border bg-card px-3 text-xs font-semibold normal-case tracking-normal text-foreground focus-visible:border-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/15"
            >
              <option value="all">All listings</option>
              <option value="true">Featured only</option>
              <option value="false">Not featured</option>
            </select>
          </label>
        </div>
      </div>

      {loading && items.length === 0 ? (
        <LoadingPanel label="Loading listings…" withSkeleton />
      ) : error ? (
        <section className="rounded-3xl border border-red-200 bg-red-50 p-6 sm:p-8">
          <h2 className="text-lg font-bold text-red-950">
            We couldn&apos;t load listings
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
            No listings found
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">
            {hasActiveFilters
              ? "No listings match these filters right now. Try clearing search or choosing a different approval status."
              : "New seller listings will appear here as soon as they are submitted for review."}
          </p>
          {hasActiveFilters ? (
            <Button
              variant="outline"
              className="mt-5"
              onClick={() => {
                setApprovalFilter("all");
                setStatusFilter("all");
                setFeaturedFilter("all");
                setSearchInput("");
                setAppliedQuery("");
                resetForFilterChange();
              }}
            >
              Reset filters
            </Button>
          ) : null}
        </section>
      ) : (
        <ul className="space-y-5">
          {items.map((listing) => {
            const approvalConfig = APPROVAL_BADGE_STYLES[listing.approvalStatus];
            const ApprovalIcon = approvalConfig.icon;
            const statusConfig = STATUS_BADGE_STYLES[listing.status];
            const seller = listing.seller;
            const isBusy = processingAction?.startsWith(`${listing.id}:`) ?? false;
            const isRejecting = rejectingId === listing.id;
            const isRemoving = removingId === listing.id;
            const isApproved = listing.approvalStatus === "approved";
            const locationLabel = listing.location.area
              ? `${listing.location.area}, ${listing.location.city}`
              : listing.location.city;

            return (
              <li
                key={listing.id}
                className="rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg font-bold text-foreground">
                        {listing.title}
                      </h2>
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${approvalConfig.className}`}
                      >
                        <ApprovalIcon className="h-3.5 w-3.5" aria-hidden="true" />
                        {approvalConfig.label}
                      </span>
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${statusConfig.className}`}
                      >
                        {statusConfig.label}
                      </span>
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
                      {listing.quantity} · {formatBdt(listing.price)}
                    </p>
                  </div>
                  <div className="text-right text-xs text-muted">
                    <p>Submitted {formatDate(listing.createdAt)}</p>
                    <p className="mt-1 inline-flex items-center gap-1">
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      {listing.views} {listing.views === 1 ? "view" : "views"}
                    </p>
                  </div>
                </div>

                {listing.images.length > 0 ? (
                  <ul className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
                    {listing.images.map((url, index) => (
                      <li
                        key={`${url}-${index}`}
                        className="aspect-[4/3] overflow-hidden rounded-xl border border-border bg-card-muted"
                      >
                        <div
                          role="img"
                          aria-label={`${listing.title} image ${index + 1}`}
                          className="h-full w-full bg-cover bg-center"
                          style={{
                            backgroundImage: `url("${url.replace(/"/g, "%22")}")`,
                          }}
                        />
                      </li>
                    ))}
                  </ul>
                ) : null}

                <div className="mt-4 grid gap-4 lg:grid-cols-[1.4fr_1fr]">
                  <div className="rounded-2xl border border-border bg-card-muted/40 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                      Description
                    </p>
                    <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-foreground">
                      {listing.description}
                    </p>
                    <p className="mt-3 inline-flex items-center gap-1.5 text-xs text-muted">
                      <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                      {locationLabel}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-border bg-card-muted/40 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                      Seller
                    </p>
                    {seller ? (
                      <>
                        <p className="mt-1.5 text-sm font-semibold text-foreground">
                          {seller.businessName ?? seller.name}
                        </p>
                        <p className="text-xs text-muted">
                          {seller.name} · {seller.email}
                        </p>
                        <p className="mt-2 text-xs text-muted">
                          Trust: {seller.ratingAverage.toFixed(1)} ★ (
                          {seller.ratingCount}{" "}
                          {seller.ratingCount === 1 ? "review" : "reviews"}) ·{" "}
                          {seller.sellerStatus ?? "unknown"} seller
                        </p>
                        {seller.isBanned || seller.isSuspended ? (
                          <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700 ring-1 ring-red-200">
                            <ShieldAlert
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                            {seller.isBanned
                              ? "Seller is banned"
                              : "Seller is suspended"}
                          </p>
                        ) : null}
                      </>
                    ) : (
                      <p className="mt-1.5 text-sm text-muted">
                        Seller account unavailable
                      </p>
                    )}
                  </div>
                </div>

                {listing.approvalStatus === "rejected" &&
                listing.rejectionReason ? (
                  <div className="mt-4 rounded-2xl border border-red-200 bg-red-50 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wider text-red-700">
                      Rejection reason
                    </p>
                    <p className="mt-1.5 text-sm leading-relaxed text-red-900">
                      {listing.rejectionReason}
                    </p>
                  </div>
                ) : null}

                <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-border pt-4">
                  {!isApproved ? (
                    <Button
                      size="sm"
                      loading={processingAction === `${listing.id}:approve`}
                      disabled={isBusy}
                      onClick={() => void handleApprove(listing)}
                    >
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      Approve
                    </Button>
                  ) : null}

                  {listing.approvalStatus !== "rejected" ? (
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-danger"
                      disabled={isBusy}
                      onClick={() => {
                        setRejectingId(isRejecting ? null : listing.id);
                        setRejectReason("");
                        setRejectError(null);
                        setRemovingId(null);
                        setRemoveError(null);
                      }}
                    >
                      <XCircle className="h-4 w-4" aria-hidden="true" />
                      Reject
                    </Button>
                  ) : null}

                  {isApproved ? (
                    <Button
                      size="sm"
                      variant={listing.isFeatured ? "secondary" : "outline"}
                      loading={processingAction === `${listing.id}:feature`}
                      disabled={isBusy}
                      onClick={() => void handleToggleFeatured(listing)}
                    >
                      <Star className="h-4 w-4" aria-hidden="true" />
                      {listing.isFeatured ? "Unfeature" : "Feature"}
                    </Button>
                  ) : (
                    <span className="text-xs text-muted">
                      Only approved listings can be featured.
                    </span>
                  )}

                  <Button
                    size="sm"
                    variant="outline"
                    className="ml-auto text-danger"
                    disabled={isBusy}
                    onClick={() => {
                      setRemovingId(isRemoving ? null : listing.id);
                      setRemoveReason("");
                      setRemoveError(null);
                      setRejectingId(null);
                      setRejectError(null);
                    }}
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                    Remove
                  </Button>
                </div>

                {isRejecting ? (
                  <div className="mt-3 rounded-2xl border border-red-200 bg-red-50 p-4">
                    <label
                      htmlFor={`reject-listing-${listing.id}`}
                      className="block text-sm font-medium text-red-950"
                    >
                      Rejection reason
                      <span className="ml-0.5 text-danger" aria-hidden="true">
                        *
                      </span>
                    </label>
                    <Textarea
                      id={`reject-listing-${listing.id}`}
                      rows={3}
                      value={rejectReason}
                      onChange={(event) => {
                        setRejectReason(event.target.value);
                        if (rejectError) setRejectError(null);
                      }}
                      placeholder="Explain why this listing is being rejected so the seller can correct it."
                      invalid={Boolean(rejectError)}
                      className="mt-1.5"
                    />
                    {rejectError ? (
                      <p role="alert" className="mt-1.5 text-sm text-danger">
                        {rejectError}
                      </p>
                    ) : null}
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        variant="danger"
                        loading={processingAction === `${listing.id}:reject`}
                        disabled={isBusy}
                        onClick={() => void handleReject(listing)}
                      >
                        <XCircle className="h-4 w-4" aria-hidden="true" />
                        Confirm rejection
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={isBusy}
                        onClick={() => {
                          setRejectingId(null);
                          setRejectReason("");
                          setRejectError(null);
                        }}
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : null}

                {isRemoving ? (
                  <div className="mt-3 rounded-2xl border border-red-200 bg-red-50 p-4">
                    <p className="text-sm font-medium text-red-950">
                      Remove &quot;{listing.title}&quot;? The listing will be
                      soft-deleted and hidden from buyers, and the seller will be
                      notified.
                    </p>
                    <label
                      htmlFor={`remove-listing-${listing.id}`}
                      className="mt-3 block text-xs font-semibold uppercase tracking-wider text-red-700"
                    >
                      Reason (optional)
                    </label>
                    <Textarea
                      id={`remove-listing-${listing.id}`}
                      rows={2}
                      value={removeReason}
                      onChange={(event) => {
                        setRemoveReason(event.target.value);
                        if (removeError) setRemoveError(null);
                      }}
                      placeholder="Optional note sent to the seller with the removal notification."
                      invalid={Boolean(removeError)}
                      className="mt-1.5"
                    />
                    {removeError ? (
                      <p role="alert" className="mt-1.5 text-sm text-danger">
                        {removeError}
                      </p>
                    ) : null}
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        variant="danger"
                        loading={processingAction === `${listing.id}:remove`}
                        disabled={isBusy}
                        onClick={() => void handleRemove(listing)}
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                        Confirm removal
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={isBusy}
                        onClick={() => {
                          setRemovingId(null);
                          setRemoveReason("");
                          setRemoveError(null);
                        }}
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
                clearPanels();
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
                clearPanels();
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
