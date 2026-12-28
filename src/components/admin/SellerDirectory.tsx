"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  Ban,
  CheckCircle2,
  Clock,
  Eye,
  Package,
  Phone,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Star,
  Store,
  Unlock,
  X,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import {
  EscrowStatusBadge,
  OrderStatusBadge,
  PaymentStatusBadge,
} from "@/components/orders/OrderBadges";
import { Button } from "@/components/ui/button";
import { LoadingPanel } from "@/components/ui/loading-panel";
import { Textarea } from "@/components/ui/textarea";
import { ApiClientError } from "@/lib/api";
import { cn, formatBdt, formatDate } from "@/lib/utils";
import {
  banUserPayloadSchema,
  suspendSellerPayloadSchema,
} from "@/schemas/admin";
import {
  fetchAdminSellerOverview,
  fetchAdminSellers,
  setSellerSuspension,
} from "@/services/admin-sellers";
import { setUserBanned } from "@/services/users";
import type {
  AdminSellerAccount,
  AdminSellerOverview,
  PaginationMeta,
  SellerStatus,
} from "@/types";

const PAGE_LIMIT = 10;

type StatusFilter = "all" | SellerStatus;
type SuspendedFilter = "all" | "suspended" | "active";
type SellerAction = "suspend" | "unsuspend" | "ban" | "unban";

interface SellerActionPanel {
  sellerId: string;
  action: SellerAction;
}

const SELLER_STATUS_FILTERS: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
];

const SELLER_STATUS_STYLES: Record<
  SellerStatus,
  { label: string; className: string; icon: typeof Clock }
> = {
  pending: {
    label: "Pending",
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

function SellerStatusBadge({ status }: { status: SellerStatus | null }) {
  if (!status) {
    return (
      <span className="inline-flex items-center rounded-full bg-stone-100 px-2.5 py-1 text-xs font-semibold text-stone-700 ring-1 ring-stone-200">
        Status unknown
      </span>
    );
  }
  const config = SELLER_STATUS_STYLES[status];
  const Icon = config.icon;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1",
        config.className
      )}
    >
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      {config.label}
    </span>
  );
}

export function SellerDirectory() {
  const [searchInput, setSearchInput] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [suspendedFilter, setSuspendedFilter] =
    useState<SuspendedFilter>("all");
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<AdminSellerAccount[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | undefined>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiClientError | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  const [overviewSellerId, setOverviewSellerId] = useState<string | null>(null);
  const [overview, setOverview] = useState<AdminSellerOverview | null>(null);
  const [overviewLoading, setOverviewLoading] = useState(false);
  const [overviewError, setOverviewError] = useState<ApiClientError | null>(
    null
  );

  const [panel, setPanel] = useState<SellerActionPanel | null>(null);
  const [reason, setReason] = useState("");
  const [panelError, setPanelError] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);

  const requestIdRef = useRef(0);
  const overviewRequestIdRef = useRef(0);

  useEffect(() => {
    const requestId = ++requestIdRef.current;
    let cancelled = false;

    async function load(): Promise<void> {
      try {
        const result = await fetchAdminSellers({
          sellerStatus: statusFilter === "all" ? undefined : statusFilter,
          isSuspended:
            suspendedFilter === "all"
              ? undefined
              : suspendedFilter === "suspended",
          search: appliedSearch || undefined,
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
            : new ApiClientError(500, "UNKNOWN", "Unable to load sellers.")
        );
      } finally {
        if (!cancelled && requestId === requestIdRef.current) setLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [statusFilter, suspendedFilter, appliedSearch, page, reloadToken]);

  function reload() {
    setLoading(true);
    setReloadToken((token) => token + 1);
  }

  function resetForFilterChange() {
    setLoading(true);
    setPage(1);
    setPanel(null);
    setPanelError(null);
  }

  function handleStatusFilterChange(next: StatusFilter) {
    if (next === statusFilter) return;
    setStatusFilter(next);
    resetForFilterChange();
  }

  function handleSuspendedFilterChange(next: SuspendedFilter) {
    if (next === suspendedFilter) return;
    setSuspendedFilter(next);
    resetForFilterChange();
  }

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = searchInput.trim();
    if (trimmed === appliedSearch && page === 1) {
      reload();
      return;
    }
    setSearchInput(trimmed);
    setAppliedSearch(trimmed);
    resetForFilterChange();
  }

  function clearSearch() {
    if (!searchInput && !appliedSearch) return;
    setSearchInput("");
    setAppliedSearch("");
    resetForFilterChange();
  }

  async function loadOverview(sellerId: string) {
    const requestId = ++overviewRequestIdRef.current;
    setOverviewSellerId(sellerId);
    setOverviewError(null);
    setOverviewLoading(true);
    try {
      const result = await fetchAdminSellerOverview(sellerId);
      if (requestId !== overviewRequestIdRef.current) return;
      setOverview(result);
    } catch (err) {
      if (requestId !== overviewRequestIdRef.current) return;
      setOverview(null);
      setOverviewError(
        err instanceof ApiClientError
          ? err
          : new ApiClientError(
              500,
              "UNKNOWN",
              "Unable to load seller overview."
            )
      );
    } finally {
      if (requestId === overviewRequestIdRef.current) {
        setOverviewLoading(false);
      }
    }
  }

  function closeOverview() {
    overviewRequestIdRef.current += 1;
    setOverviewSellerId(null);
    setOverview(null);
    setOverviewError(null);
    setOverviewLoading(false);
  }

  function handleViewOverview(seller: AdminSellerAccount) {
    if (overviewSellerId === seller.id) {
      closeOverview();
      return;
    }
    setOverview(null);
    void loadOverview(seller.id);
  }

  function openPanel(seller: AdminSellerAccount, action: SellerAction) {
    setPanel((current) =>
      current?.sellerId === seller.id && current.action === action
        ? null
        : { sellerId: seller.id, action }
    );
    setReason("");
    setPanelError(null);
  }

  function closePanel() {
    setPanel(null);
    setReason("");
    setPanelError(null);
  }

  async function refreshOverviewIfOpen(sellerId: string) {
    if (overviewSellerId === sellerId) {
      await loadOverview(sellerId);
    }
  }

  async function handleSuspend(
    seller: AdminSellerAccount,
    nextSuspended: boolean
  ) {
    const parsed = suspendSellerPayloadSchema.safeParse({
      isSuspended: nextSuspended,
      reason: reason.trim() ? reason.trim() : undefined,
    });
    if (!parsed.success) {
      setPanelError(
        parsed.error.issues[0]?.message ?? "Please check the reason field."
      );
      return;
    }

    setProcessing(true);
    setPanelError(null);
    try {
      const result = await setSellerSuspension(seller.id, parsed.data);
      toast.success(
        result.isSuspended
          ? `${seller.businessName ?? seller.name} has been suspended and notified.`
          : `${seller.businessName ?? seller.name} has been reinstated and notified.`
      );
      closePanel();
      reload();
      await refreshOverviewIfOpen(seller.id);
    } catch (err) {
      const message =
        err instanceof ApiClientError
          ? err.message
          : "Could not update seller suspension. Please try again.";
      setPanelError(message);
      toast.error(message);
    } finally {
      setProcessing(false);
    }
  }

  async function handleBan(seller: AdminSellerAccount, nextBanned: boolean) {
    const parsed = banUserPayloadSchema.safeParse({
      isBanned: nextBanned,
      reason: reason.trim() ? reason.trim() : undefined,
    });
    if (!parsed.success) {
      setPanelError(
        parsed.error.issues[0]?.message ?? "Please check the reason field."
      );
      return;
    }

    setProcessing(true);
    setPanelError(null);
    try {
      const result = await setUserBanned(seller.id, parsed.data);
      toast.success(
        result.isBanned
          ? `${seller.businessName ?? seller.name} has been banned.`
          : `${seller.businessName ?? seller.name} has been unbanned and notified.`
      );
      closePanel();
      reload();
      await refreshOverviewIfOpen(seller.id);
    } catch (err) {
      const message =
        err instanceof ApiClientError
          ? err.message
          : "Could not update this seller account. Please try again.";
      setPanelError(message);
      toast.error(message);
    } finally {
      setProcessing(false);
    }
  }

  const hasActiveFilters =
    statusFilter !== "all" ||
    suspendedFilter !== "all" ||
    Boolean(appliedSearch);

  return (
    <div>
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
            <label htmlFor="admin-seller-search" className="sr-only">
              Search sellers
            </label>
            <input
              id="admin-seller-search"
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search by name, email, or business name..."
              className="h-11 w-full rounded-xl border border-border bg-card pl-9 pr-3 text-sm text-foreground shadow-sm placeholder:text-muted/70 focus-visible:border-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/15"
            />
          </div>
          <div className="flex gap-2">
            <Button type="submit" variant="outline">
              <Search className="h-4 w-4" aria-hidden="true" />
              Search
            </Button>
            {searchInput || appliedSearch ? (
              <Button type="button" variant="ghost" onClick={clearSearch}>
                <X className="h-4 w-4" aria-hidden="true" />
                Clear
              </Button>
            ) : null}
          </div>
        </form>

        <div className="flex flex-wrap items-center gap-2">
          {SELLER_STATUS_FILTERS.map((filter) => (
            <button
              key={filter.value}
              type="button"
              onClick={() => handleStatusFilterChange(filter.value)}
              aria-pressed={statusFilter === filter.value}
              className={cn(
                "h-10 rounded-xl border px-4 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25",
                statusFilter === filter.value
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
            Suspension
            <select
              value={suspendedFilter}
              onChange={(event) =>
                handleSuspendedFilterChange(
                  event.target.value as SuspendedFilter
                )
              }
              className="h-9 rounded-xl border border-border bg-card px-3 text-xs font-semibold normal-case tracking-normal text-foreground focus-visible:border-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/15"
            >
              <option value="all">Any status</option>
              <option value="active">Active only</option>
              <option value="suspended">Suspended only</option>
            </select>
          </label>
        </div>
      </div>

      {overviewSellerId ? (
        <section
          aria-label="Seller overview"
          className="mb-6 rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-6"
        >
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-foreground">
              Seller overview
            </h2>
            <Button variant="ghost" size="sm" onClick={closeOverview}>
              <X className="h-4 w-4" aria-hidden="true" />
              Close overview
            </Button>
          </div>
          {overviewLoading ? (
            <LoadingPanel label="Loading seller overview..." />
          ) : overviewError ? (
            <div
              role="alert"
              className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-900"
            >
              <p>{overviewError.message}</p>
              <Button
                variant="outline"
                size="sm"
                className="mt-3"
                onClick={() => void loadOverview(overviewSellerId)}
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Try again
              </Button>
            </div>
          ) : overview ? (
            <SellerOverviewContent overview={overview} />
          ) : null}
        </section>
      ) : null}

      {loading && items.length === 0 ? (
        <LoadingPanel label="Loading sellers..." withSkeleton />
      ) : error ? (
        <section
          role="alert"
          className="rounded-3xl border border-red-200 bg-red-50 p-6 sm:p-8"
        >
          <h2 className="text-lg font-bold text-red-950">
            We couldn&apos;t load sellers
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
            <Store className="h-6 w-6" aria-hidden="true" />
          </span>
          <h2 className="mt-4 text-lg font-bold text-foreground">
            No sellers found
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">
            {hasActiveFilters
              ? "No seller accounts match these filters right now. Try clearing the search or choosing a different status."
              : "Approved sellers will appear here once applications are approved or buyers are promoted."}
          </p>
          {hasActiveFilters ? (
            <Button
              variant="outline"
              className="mt-5"
              onClick={() => {
                setStatusFilter("all");
                setSuspendedFilter("all");
                setSearchInput("");
                setAppliedSearch("");
                resetForFilterChange();
              }}
            >
              Reset filters
            </Button>
          ) : null}
        </section>
      ) : (
        <ul className="space-y-5">
          {items.map((seller) => {
            const isPanelOpen = panel?.sellerId === seller.id;
            const action = isPanelOpen ? panel.action : null;
            const isBusy = processing && isPanelOpen;
            const isViewingOverview = overviewSellerId === seller.id;

            return (
              <li
                key={seller.id}
                className="rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="break-words text-lg font-bold text-foreground">
                        {seller.businessName ?? seller.name}
                      </h3>
                      <SellerStatusBadge status={seller.sellerStatus} />
                      {seller.isSuspended ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800 ring-1 ring-amber-200">
                          <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                          Suspended
                        </span>
                      ) : null}
                      {seller.isBanned ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-red-100 px-2.5 py-1 text-xs font-semibold text-red-800 ring-1 ring-red-200">
                          <Ban className="h-3.5 w-3.5" aria-hidden="true" />
                          Banned
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-1 text-sm text-muted">
                      {seller.name} - {seller.email}
                    </p>
                    <p className="mt-1 text-xs text-muted">
                      Joined {formatDate(seller.createdAt)}
                      {seller.phone ? (
                        <span className="inline-flex items-center gap-1">
                          {" - "}
                          <Phone className="h-3 w-3" aria-hidden="true" />
                          {seller.phone}
                        </span>
                      ) : null}
                    </p>
                  </div>
                  <div className="text-right text-xs text-muted">
                    <p className="inline-flex items-center gap-1">
                      <Star
                        className="h-3.5 w-3.5 text-amber-500"
                        aria-hidden="true"
                      />
                      {seller.ratingCount > 0
                        ? `${seller.ratingAverage.toFixed(1)} / 5 (${seller.ratingCount})`
                        : "No reviews yet"}
                    </p>
                    <p className="mt-2">
                      {seller.listingsCount}{" "}
                      {seller.listingsCount === 1 ? "listing" : "listings"} -{" "}
                      {seller.salesCount}{" "}
                      {seller.salesCount === 1 ? "sale" : "sales"}
                    </p>
                  </div>
                </div>

                {seller.businessDescription ? (
                  <p className="mt-4 whitespace-pre-line rounded-2xl border border-border bg-card-muted/40 p-4 text-sm leading-relaxed text-foreground">
                    {seller.businessDescription}
                  </p>
                ) : null}

                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-4">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleViewOverview(seller)}
                  >
                    <Eye className="h-4 w-4" aria-hidden="true" />
                    {isViewingOverview ? "Hide overview" : "View overview"}
                  </Button>
                  <Button
                    variant={seller.isSuspended ? "outline" : "secondary"}
                    size="sm"
                    disabled={isBusy}
                    onClick={() =>
                      openPanel(
                        seller,
                        seller.isSuspended ? "unsuspend" : "suspend"
                      )
                    }
                  >
                    {seller.isSuspended ? (
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                    )}
                    {seller.isSuspended
                      ? "Reinstate seller"
                      : "Suspend seller"}
                  </Button>
                  <Button
                    variant={seller.isBanned ? "outline" : "danger"}
                    size="sm"
                    disabled={isBusy}
                    onClick={() =>
                      openPanel(seller, seller.isBanned ? "unban" : "ban")
                    }
                  >
                    {seller.isBanned ? (
                      <Unlock className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Ban className="h-4 w-4" aria-hidden="true" />
                    )}
                    {seller.isBanned ? "Unban account" : "Ban account"}
                  </Button>
                </div>

                {action === "suspend" || action === "unsuspend" ? (
                  <div
                    className={cn(
                      "mt-4 rounded-2xl border p-4",
                      action === "suspend"
                        ? "border-amber-200 bg-amber-50"
                        : "border-emerald-200 bg-emerald-50"
                    )}
                  >
                    <p
                      className={cn(
                        "text-sm font-medium",
                        action === "suspend"
                          ? "text-amber-950"
                          : "text-emerald-950"
                      )}
                    >
                      {action === "suspend"
                        ? `Suspend ${seller.businessName ?? seller.name}? Selling actions are paused while the account is suspended, and the seller is notified.`
                        : `Reinstate ${seller.businessName ?? seller.name}? Selling access will be restored and the seller is notified.`}
                    </p>
                    <label
                      htmlFor={`seller-reason-${seller.id}`}
                      className={cn(
                        "mt-3 block text-xs font-semibold uppercase tracking-wider",
                        action === "suspend"
                          ? "text-amber-800"
                          : "text-emerald-800"
                      )}
                    >
                      Reason (optional, sent to seller)
                    </label>
                    <Textarea
                      id={`seller-reason-${seller.id}`}
                      rows={2}
                      maxLength={300}
                      value={reason}
                      onChange={(event) => {
                        setReason(event.target.value);
                        if (panelError) setPanelError(null);
                      }}
                      placeholder="Reason for the suspension or reinstatement."
                      invalid={Boolean(panelError)}
                      className="mt-1.5"
                    />
                    {panelError ? (
                      <p role="alert" className="mt-1.5 text-sm text-danger">
                        {panelError}
                      </p>
                    ) : null}
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        variant={action === "suspend" ? "danger" : "primary"}
                        loading={isBusy}
                        onClick={() =>
                          void handleSuspend(seller, action === "suspend")
                        }
                      >
                        {action === "suspend" ? (
                          <ShieldAlert
                            className="h-4 w-4"
                            aria-hidden="true"
                          />
                        ) : (
                          <CheckCircle2
                            className="h-4 w-4"
                            aria-hidden="true"
                          />
                        )}
                        {isBusy
                          ? action === "suspend"
                            ? "Suspending..."
                            : "Reinstating..."
                          : action === "suspend"
                            ? "Confirm suspension"
                            : "Confirm reinstatement"}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={isBusy}
                        onClick={closePanel}
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : null}

                {action === "ban" || action === "unban" ? (
                  <div
                    className={cn(
                      "mt-4 rounded-2xl border p-4",
                      action === "ban"
                        ? "border-red-200 bg-red-50"
                        : "border-emerald-200 bg-emerald-50"
                    )}
                  >
                    <p
                      className={cn(
                        "text-sm font-medium",
                        action === "ban"
                          ? "text-red-950"
                          : "text-emerald-950"
                      )}
                    >
                      {action === "ban"
                        ? `Ban ${seller.businessName ?? seller.name}? The account will be blocked from signing in and using the marketplace. Seller bans use the shared account ban governance route.`
                        : `Unban ${seller.businessName ?? seller.name}? Account access will be restored and the user is notified.`}
                    </p>
                    <label
                      htmlFor={`seller-ban-reason-${seller.id}`}
                      className={cn(
                        "mt-3 block text-xs font-semibold uppercase tracking-wider",
                        action === "ban" ? "text-red-700" : "text-emerald-800"
                      )}
                    >
                      Reason (optional, audit record)
                    </label>
                    <Textarea
                      id={`seller-ban-reason-${seller.id}`}
                      rows={2}
                      maxLength={300}
                      value={reason}
                      onChange={(event) => {
                        setReason(event.target.value);
                        if (panelError) setPanelError(null);
                      }}
                      placeholder="Internal reason for the admin audit record."
                      invalid={Boolean(panelError)}
                      className="mt-1.5"
                    />
                    {panelError ? (
                      <p role="alert" className="mt-1.5 text-sm text-danger">
                        {panelError}
                      </p>
                    ) : null}
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        variant={action === "ban" ? "danger" : "primary"}
                        loading={isBusy}
                        onClick={() =>
                          void handleBan(seller, action === "ban")
                        }
                      >
                        {action === "ban" ? (
                          <Ban className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <Unlock className="h-4 w-4" aria-hidden="true" />
                        )}
                        {isBusy
                          ? action === "ban"
                            ? "Banning..."
                            : "Unbanning..."
                          : action === "ban"
                            ? "Confirm ban"
                            : "Confirm unban"}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={isBusy}
                        onClick={closePanel}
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
            {meta.total === 1 ? "seller" : "sellers"}
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1 || loading}
              onClick={() => {
                setLoading(true);
                closePanel();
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
                closePanel();
                setPage((current) => current + 1);
              }}
            >
              Next
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function SellerOverviewContent({
  overview,
}: {
  overview: AdminSellerOverview;
}) {
  const { seller, listings, sales } = overview;
  const stats = [
    { label: "Total orders", value: String(sales.totalOrders) },
    { label: "Completed", value: String(sales.completedOrders) },
    { label: "Active", value: String(sales.activeOrders) },
    { label: "Refunded", value: String(sales.refundedOrders) },
    { label: "Cancelled", value: String(sales.cancelledOrders) },
  ];
  const money = [
    { label: "Paid orders", value: formatBdt(sales.paidAmount) },
    {
      label: "Completed payouts",
      value: formatBdt(sales.completedPayoutAmount),
    },
    { label: "Escrow held", value: formatBdt(sales.escrowHeldAmount) },
    { label: "Refunded", value: formatBdt(sales.refundedAmount) },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-lg font-bold text-foreground">
              {seller.businessName ?? seller.name}
            </p>
            <SellerStatusBadge status={seller.sellerStatus} />
            {seller.isSuspended ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800 ring-1 ring-amber-200">
                <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                Suspended
              </span>
            ) : null}
            {seller.isBanned ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-red-100 px-2.5 py-1 text-xs font-semibold text-red-800 ring-1 ring-red-200">
                <Ban className="h-3.5 w-3.5" aria-hidden="true" />
                Banned
              </span>
            ) : null}
          </div>
          <p className="mt-1 text-sm text-muted">
            {seller.name} - {seller.email}
            {seller.phone ? ` - ${seller.phone}` : ""}
          </p>
          <p className="mt-1 break-all font-mono text-[11px] text-muted">
            {seller.id}
          </p>
        </div>
        <div className="text-right text-xs text-muted">
          <p>Joined {formatDate(seller.createdAt)}</p>
          <p className="mt-1 inline-flex items-center gap-1">
            <Star className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
            {seller.ratingCount > 0
              ? `${seller.ratingAverage.toFixed(1)} / 5 (${seller.ratingCount})`
              : "No reviews yet"}
          </p>
        </div>
      </div>

      <div className="grid gap-2 sm:grid-cols-5">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="rounded-2xl border border-border bg-card-muted/40 p-3"
          >
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
              {stat.label}
            </p>
            <p className="mt-1 text-lg font-bold text-foreground">
              {stat.value}
            </p>
          </div>
        ))}
      </div>

      <div className="grid gap-2 sm:grid-cols-4">
        {money.map((entry) => (
          <div
            key={entry.label}
            className="rounded-2xl border border-border bg-card-muted/40 p-3"
          >
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
              {entry.label}
            </p>
            <p className="mt-1 text-sm font-bold text-foreground">
              {entry.value}
            </p>
          </div>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <div>
          <h3 className="flex items-center gap-1.5 text-sm font-bold text-foreground">
            <Package className="h-4 w-4 text-primary" aria-hidden="true" />
            Listings ({listings.length})
          </h3>
          {listings.length === 0 ? (
            <p className="mt-2 rounded-2xl border border-dashed border-border p-4 text-sm text-muted">
              This seller has no non-deleted listings yet.
            </p>
          ) : (
            <ul className="mt-2 divide-y divide-border rounded-2xl border border-border">
              {listings.map((listing) => (
                <li key={listing.id} className="p-3 text-sm">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <p className="min-w-0 break-words font-semibold text-foreground">
                      {listing.title}
                    </p>
                    <p className="shrink-0 font-semibold text-foreground">
                      {formatBdt(listing.price)}
                    </p>
                  </div>
                  <p className="mt-1 text-xs text-muted">
                    {listing.approvalStatus} approval - {listing.status} - Qty{" "}
                    {listing.quantity}
                    {listing.isDeleted ? " - Deleted" : ""}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div>
          <h3 className="flex items-center gap-1.5 text-sm font-bold text-foreground">
            <ShieldCheck className="h-4 w-4 text-primary" aria-hidden="true" />
            Recent orders ({sales.recentOrders.length})
          </h3>
          {sales.recentOrders.length === 0 ? (
            <p className="mt-2 rounded-2xl border border-dashed border-border p-4 text-sm text-muted">
              This seller has no orders yet.
            </p>
          ) : (
            <ul className="mt-2 divide-y divide-border rounded-2xl border border-border">
              {sales.recentOrders.map((order) => (
                <li key={order.id} className="p-3 text-sm">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <Link
                        href={`/dashboard/admin/orders/${order.id}`}
                        className="font-semibold text-primary underline-offset-4 hover:underline"
                      >
                        Order #{order.orderNumber}
                      </Link>
                      <p className="mt-0.5 truncate text-xs text-muted">
                        {order.itemSnapshot.title} - Buyer:{" "}
                        {order.buyer?.name ?? "Buyer"} -{" "}
                        {formatDate(order.createdAt)}
                      </p>
                    </div>
                    <p className="shrink-0 font-semibold text-foreground">
                      {formatBdt(order.amount)}
                    </p>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <OrderStatusBadge status={order.status} />
                    <PaymentStatusBadge status={order.paymentStatus} />
                    <EscrowStatusBadge status={order.escrowStatus} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
