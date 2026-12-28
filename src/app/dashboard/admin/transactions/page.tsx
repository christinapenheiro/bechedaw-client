"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CreditCard,
  RefreshCw,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { PaymentStatusBadge } from "@/components/orders/OrderBadges";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LoadingPanel } from "@/components/ui/loading-panel";
import { ApiClientError } from "@/lib/api";
import {
  dateInputToEndIso,
  dateInputToStartIso,
  isValidDateRange,
} from "@/lib/date-range";
import { formatBdt, formatDate } from "@/lib/utils";
import { fetchAdminTransactions } from "@/services/payments";
import type {
  AdminTransaction,
  PaginationMeta,
  PaymentStatus,
  Role,
} from "@/types";

const ADMIN_ROLES: Role[] = ["admin"];
const PAGE_LIMIT = 10;

const PAYMENT_STATUS_OPTIONS: PaymentStatus[] = [
  "pending",
  "paid",
  "failed",
  "cancelled",
  "refunded",
];

type StatusFilter = "all" | PaymentStatus;

interface AppliedFilters {
  search: string;
  status: StatusFilter;
  fromIso?: string;
  toIso?: string;
}

const EMPTY_APPLIED: AppliedFilters = {
  search: "",
  status: "all",
};

export default function AdminTransactionsPage() {
  return (
    <RequireAuth roles={ADMIN_ROLES}>
      <AdminTransactions />
    </RequireAuth>
  );
}

function AdminTransactions() {
  const [searchInput, setSearchInput] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [fromInput, setFromInput] = useState("");
  const [toInput, setToInput] = useState("");
  const [dateError, setDateError] = useState<string | null>(null);
  const [applied, setApplied] = useState<AppliedFilters>(EMPTY_APPLIED);

  const [page, setPage] = useState(1);
  const [items, setItems] = useState<AdminTransaction[]>([]);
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
        const result = await fetchAdminTransactions({
          status: applied.status === "all" ? undefined : applied.status,
          search: applied.search || undefined,
          from: applied.fromIso,
          to: applied.toIso,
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
            : new ApiClientError(
                500,
                "UNKNOWN",
                "Unable to load transactions."
              )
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

  function handleApplyFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isValidDateRange(fromInput, toInput)) {
      setDateError("The end date must be on or after the start date.");
      return;
    }
    setDateError(null);
    setLoading(true);
    setPage(1);
    setApplied({
      search: searchInput.trim(),
      status: statusFilter,
      fromIso: dateInputToStartIso(fromInput),
      toIso: dateInputToEndIso(toInput),
    });
  }

  function resetFilters() {
    setSearchInput("");
    setStatusFilter("all");
    setFromInput("");
    setToInput("");
    setDateError(null);
    setLoading(true);
    setPage(1);
    setApplied(EMPTY_APPLIED);
  }

  const hasActiveFilters =
    applied.search !== "" ||
    applied.status !== "all" ||
    Boolean(applied.fromIso) ||
    Boolean(applied.toIso);

  return (
    <>
      <DashboardHeader
        badge={
          <span className="inline-flex items-center gap-1.5 rounded-full bg-stone-900 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-white">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Administrator
          </span>
        }
        title="Transactions"
        description="Review the platform-wide BDT payment ledger with transaction status, order, buyer, seller, and date-range filters. Gateway secrets are never exposed."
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
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <label htmlFor="admin-transaction-search" className="sr-only">
              Search transactions
            </label>
            <input
              id="admin-transaction-search"
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search transaction ID, order number, buyer/seller name or email, or ID..."
              className="h-11 w-full rounded-xl border border-border bg-card pl-9 pr-3 text-sm text-foreground shadow-sm placeholder:text-muted/70 focus-visible:border-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/15"
            />
          </div>
          {searchInput ? (
            <Button
              type="button"
              variant="ghost"
              onClick={() => setSearchInput("")}
            >
              <X className="h-4 w-4" aria-hidden="true" />
              Clear search
            </Button>
          ) : null}
        </div>

        <div className="grid gap-3 border-t border-border pt-4 sm:grid-cols-3">
          <label className="block text-xs font-semibold uppercase tracking-wider text-muted">
            Payment status
            <select
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(event.target.value as StatusFilter)
              }
              className="mt-1.5 h-10 w-full rounded-xl border border-border bg-card px-3 text-sm font-medium normal-case tracking-normal text-foreground focus-visible:border-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/15"
            >
              <option value="all">Any status</option>
              {PAYMENT_STATUS_OPTIONS.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </label>

          <label className="block text-xs font-semibold uppercase tracking-wider text-muted">
            From date
            <Input
              type="date"
              value={fromInput}
              onChange={(event) => {
                setFromInput(event.target.value);
                if (dateError) setDateError(null);
              }}
              className="mt-1.5 font-medium"
            />
          </label>

          <label className="block text-xs font-semibold uppercase tracking-wider text-muted">
            To date
            <Input
              type="date"
              value={toInput}
              onChange={(event) => {
                setToInput(event.target.value);
                if (dateError) setDateError(null);
              }}
              invalid={Boolean(dateError)}
              className="mt-1.5 font-medium"
            />
          </label>
        </div>

        {dateError ? (
          <p role="alert" className="text-sm text-danger">
            {dateError}
          </p>
        ) : null}

        <div className="flex flex-wrap items-center gap-2">
          <Button type="submit">
            <Search className="h-4 w-4" aria-hidden="true" />
            Apply filters
          </Button>
          {hasActiveFilters ||
          searchInput ||
          statusFilter !== "all" ||
          fromInput ||
          toInput ? (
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
        <LoadingPanel label="Loading transactions..." withSkeleton />
      ) : error ? (
        <section
          role="alert"
          className="rounded-3xl border border-red-200 bg-red-50 p-6 sm:p-8"
        >
          <h2 className="text-lg font-bold text-red-950">
            We couldn&apos;t load transactions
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
            <CreditCard className="h-6 w-6" aria-hidden="true" />
          </span>
          <h2 className="mt-4 text-lg font-bold text-foreground">
            No transactions found
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">
            {hasActiveFilters
              ? "No payment records match these filters right now. Try clearing or widening the filters."
              : "Payment intents and completed transactions will appear here once buyers begin checkout."}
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
        <div className="overflow-hidden rounded-3xl border border-border bg-card shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1080px] border-collapse text-left text-sm">
              <thead className="bg-card-muted/60 text-xs uppercase tracking-wider text-muted">
                <tr>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Transaction
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Order
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Buyer
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Seller
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Listing
                  </th>
                  <th scope="col" className="px-4 py-3 text-right font-semibold">
                    Amount
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {items.map((transaction) => (
                  <tr key={transaction.id} className="align-top">
                    <td className="px-4 py-4">
                      <p className="break-all font-mono text-xs font-semibold text-foreground">
                        {transaction.transactionId}
                      </p>
                      <p className="mt-1 text-xs text-muted">
                        {transaction.method}
                      </p>
                      <p className="mt-1 text-xs text-muted">
                        {formatDate(transaction.createdAt)}
                      </p>
                    </td>
                    <td className="px-4 py-4">
                      {transaction.orderId ? (
                        <Link
                          href={`/dashboard/admin/orders/${transaction.orderId}`}
                          className="font-semibold text-primary underline-offset-4 hover:underline"
                        >
                          {transaction.orderNumber ??
                            `Order ${transaction.orderId}`}
                        </Link>
                      ) : (
                        <span className="text-xs text-muted">
                          Not linked to an order
                        </span>
                      )}
                      {transaction.orderId ? (
                        <p className="mt-1 break-all font-mono text-[11px] text-muted">
                          {transaction.orderId}
                        </p>
                      ) : null}
                    </td>
                    <td className="px-4 py-4">
                      {transaction.buyer ? (
                        <>
                          <p className="font-medium text-foreground">
                            {transaction.buyer.name}
                          </p>
                          <p className="break-all text-xs text-muted">
                            {transaction.buyer.email}
                          </p>
                        </>
                      ) : (
                        <span className="text-xs text-muted">
                          Buyer unavailable
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-4">
                      {transaction.seller ? (
                        <>
                          <p className="font-medium text-foreground">
                            {transaction.seller.businessName ??
                              transaction.seller.name}
                          </p>
                          <p className="break-all text-xs text-muted">
                            {transaction.seller.email}
                          </p>
                        </>
                      ) : (
                        <span className="text-xs text-muted">
                          Seller unavailable
                        </span>
                      )}
                    </td>
                    <td className="max-w-[220px] px-4 py-4">
                      {transaction.listingTitle ? (
                        <p className="break-words font-medium text-foreground">
                          {transaction.listingTitle}
                        </p>
                      ) : (
                        <span className="text-xs text-muted">
                          Listing unavailable
                        </span>
                      )}
                      <p className="mt-1 break-all font-mono text-[11px] text-muted">
                        {transaction.listingId}
                      </p>
                    </td>
                    <td className="px-4 py-4 text-right">
                      <p className="font-bold text-foreground">
                        {formatBdt(transaction.amount)}
                      </p>
                      <p className="mt-1 text-xs text-muted">
                        {transaction.currency}
                      </p>
                    </td>
                    <td className="px-4 py-4">
                      <PaymentStatusBadge status={transaction.status} />
                      {transaction.refundRefId ? (
                        <p className="mt-2 break-all text-[11px] leading-relaxed text-muted">
                          Refund ref: {transaction.refundRefId}
                          {transaction.refundedAt
                            ? ` on ${formatDate(transaction.refundedAt)}`
                            : ""}
                        </p>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {meta && meta.totalPages > 1 ? (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-3 text-sm">
          <p className="text-muted">
            Page {meta.page} of {meta.totalPages} - {meta.total}{" "}
            {meta.total === 1 ? "transaction" : "transactions"}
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

      {items.length > 0 ? (
        <p className="mt-4 text-xs text-muted">
          Ledger view: {meta?.total ?? items.length}{" "}
          {(meta?.total ?? items.length) === 1
            ? "payment record"
            : "payment records"}{" "}
          matching the current filters.
          <Link
            href="/dashboard/admin/orders"
            className="ml-2 inline-flex items-center gap-1 font-semibold text-primary underline-offset-4 hover:underline"
          >
            Open Admin orders
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </p>
      ) : null}
    </>
  );
}
