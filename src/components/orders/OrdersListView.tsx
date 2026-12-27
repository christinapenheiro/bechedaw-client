"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Compass,
  Package,
  RefreshCw,
  Store,
} from "lucide-react";
import { OrderCard } from "@/components/orders/OrderCard";
import { Button } from "@/components/ui/button";
import { ApiClientError } from "@/lib/api";
import { cn } from "@/lib/utils";
import { fetchMyPurchases, fetchMySales } from "@/services/orders";
import type { Order, OrderStatus, PaginationMeta } from "@/types";

const PAGE_LIMIT = 10;

type StatusFilter = "all" | Extract<
  OrderStatus,
  "confirmed" | "shipped" | "delivered" | "completed" | "refunded"
>;

const STATUS_FILTERS: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "confirmed", label: "Confirmed" },
  { value: "shipped", label: "Shipped" },
  { value: "delivered", label: "Delivered" },
  { value: "completed", label: "Completed" },
  { value: "refunded", label: "Refunded" },
];

interface OrdersListViewProps {
  kind: "purchases" | "sales";
  detailBasePath: string;
}

export function OrdersListView({ kind, detailBasePath }: OrdersListViewProps) {
  const isSales = kind === "sales";
  const perspective = isSales ? "seller" : "buyer";

  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<Order[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | undefined>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiClientError | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const requestIdRef = useRef(0);

  useEffect(() => {
    const requestId = ++requestIdRef.current;
    const cancelled = { value: false };

    async function load(): Promise<void> {
      try {
        const fetcher = isSales ? fetchMySales : fetchMyPurchases;
        const result = await fetcher({
          status: statusFilter === "all" ? undefined : statusFilter,
          page,
          limit: PAGE_LIMIT,
        });
        if (cancelled.value || requestId !== requestIdRef.current) return;
        setItems(result.items);
        setMeta(result.meta);
        setError(null);
      } catch (err) {
        if (cancelled.value || requestId !== requestIdRef.current) return;
        setError(
          err instanceof ApiClientError
            ? err
            : new ApiClientError(
                500,
                "UNKNOWN",
                isSales
                  ? "Unable to load your sales right now."
                  : "Unable to load your orders right now."
              )
        );
      } finally {
        if (!cancelled.value && requestId === requestIdRef.current) {
          setLoading(false);
        }
      }
    }

    void load();
    return () => {
      cancelled.value = true;
    };
  }, [isSales, statusFilter, page, reloadToken]);

  function reload(): void {
    setLoading(true);
    setReloadToken((token) => token + 1);
  }

  function handleFilterChange(next: StatusFilter): void {
    if (next === statusFilter) return;
    setLoading(true);
    setItems([]);
    setMeta(undefined);
    setStatusFilter(next);
    setPage(1);
  }

  function goToPage(next: number): void {
    setLoading(true);
    setPage(next);
  }

  const noun = isSales ? "sale" : "order";
  const nounPlural = isSales ? "sales" : "orders";

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center gap-2">
        {STATUS_FILTERS.map((filter) => (
          <button
            key={filter.value}
            type="button"
            onClick={() => handleFilterChange(filter.value)}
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

      {loading && items.length === 0 ? (
        <OrdersListSkeleton />
      ) : error ? (
        <section
          role="alert"
          className="rounded-3xl border border-red-200 bg-red-50 p-6 sm:p-8"
        >
          <h2 className="text-lg font-bold text-red-950">
            We couldn&apos;t load your {nounPlural}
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
        <section className="rounded-3xl border border-dashed border-border bg-card p-8 text-center sm:p-12">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Package className="h-7 w-7" aria-hidden="true" />
          </span>
          <h2 className="mt-5 text-xl font-bold text-foreground">
            {statusFilter === "all"
              ? `No ${nounPlural} yet`
              : `No ${nounPlural} match this status`}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">
            {statusFilter === "all"
              ? isSales
                ? "When a buyer pays for one of your listings, the order will appear here so you can ship it and confirm delivery."
                : "When you complete a verified checkout, your order will appear here with its payment status, escrow state, and delivery confirmations."
              : `Try choosing a different status filter to see your ${nounPlural}.`}
          </p>
          {statusFilter === "all" ? (
            isSales ? (
              <Link
                href="/dashboard/seller/listings"
                className="mt-6 inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/30"
              >
                <Store className="h-4 w-4" aria-hidden="true" />
                Manage listings
              </Link>
            ) : (
              <Link
                href="/browse"
                className="mt-6 inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/30"
              >
                <Compass className="h-4 w-4" aria-hidden="true" />
                Browse listings
              </Link>
            )
          ) : (
            <Button
              variant="outline"
              className="mt-6"
              onClick={() => handleFilterChange("all")}
            >
              Show all {nounPlural}
            </Button>
          )}
        </section>
      ) : (
        <>
          <p className="mb-5 text-sm text-muted" aria-live="polite">
            <span className="font-semibold text-foreground">
              {meta?.total ?? items.length}
            </span>{" "}
            {meta?.total === 1 ? noun : nounPlural}
            {meta
              ? ` · Page ${meta.page} of ${Math.max(meta.totalPages, 1)}`
              : null}
          </p>

          <ul className="space-y-5">
            {items.map((order) => (
              <li key={order.id}>
                <OrderCard
                  order={order}
                  perspective={perspective}
                  detailHref={`${detailBasePath}/${encodeURIComponent(order.id)}`}
                />
              </li>
            ))}
          </ul>

          {meta && meta.totalPages > 1 ? (
            <nav
              aria-label={`${isSales ? "Sales" : "Orders"} pagination`}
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
      )}
    </>
  );
}

function OrdersListSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading orders"
      className="space-y-5"
    >
      {Array.from({ length: 3 }).map((_, index) => (
        <div
          key={index}
          className="rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-6"
        >
          <div className="flex flex-col gap-5 sm:flex-row">
            <div className="h-40 w-full animate-pulse rounded-2xl bg-card-muted sm:h-28 sm:w-28" />
            <div className="flex-1 space-y-3">
              <div className="h-4 w-32 animate-pulse rounded bg-card-muted" />
              <div className="h-5 w-3/5 animate-pulse rounded bg-card-muted" />
              <div className="h-4 w-2/5 animate-pulse rounded bg-card-muted" />
              <div className="flex gap-2">
                <div className="h-6 w-24 animate-pulse rounded-full bg-card-muted" />
                <div className="h-6 w-24 animate-pulse rounded-full bg-card-muted" />
              </div>
              <div className="h-10 w-full animate-pulse rounded-xl bg-card-muted" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
