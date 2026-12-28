"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  MapPin,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Truck,
  X,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import {
  EscrowStatusBadge,
  OrderStatusBadge,
  PaymentStatusBadge,
  RefundStatusBadge,
} from "@/components/orders/OrderBadges";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LoadingPanel } from "@/components/ui/loading-panel";
import { Textarea } from "@/components/ui/textarea";
import { ApiClientError } from "@/lib/api";
import {
  dateInputToEndIso,
  dateInputToStartIso,
  isValidDateRange,
} from "@/lib/date-range";
import { cn, formatBdt, formatDate } from "@/lib/utils";
import {
  adminOrderOverridePayloadSchema,
  adminRefundDecisionPayloadSchema,
} from "@/schemas/admin";
import {
  adminOverrideOrder,
  decideAdminRefund,
  fetchAdminOrders,
} from "@/services/orders";
import type {
  EscrowStatus,
  Order,
  OrderStatus,
  PaginationMeta,
  PaymentStatus,
  Role,
} from "@/types";

const ADMIN_ROLES: Role[] = ["admin"];
const PAGE_LIMIT = 10;

const ORDER_STATUS_OPTIONS: OrderStatus[] = [
  "confirmed",
  "shipped",
  "delivered",
  "completed",
  "cancelled",
  "refunded",
];

const PAYMENT_STATUS_OPTIONS: PaymentStatus[] = [
  "pending",
  "paid",
  "failed",
  "cancelled",
  "refunded",
];

const ESCROW_STATUS_OPTIONS: EscrowStatus[] = ["held", "released", "refunded"];

type StatusFilter = "all" | OrderStatus;
type PaymentFilter = "all" | PaymentStatus;
type EscrowFilter = "all" | EscrowStatus;

interface AppliedFilters {
  search: string;
  status: StatusFilter;
  paymentStatus: PaymentFilter;
  escrowStatus: EscrowFilter;
  fromIso?: string;
  toIso?: string;
}

type ActionPanel =
  | { orderId: string; kind: "refund"; decision: "approved" | "rejected" }
  | { orderId: string; kind: "override"; overrideAction: "complete" | "refund" };

const EMPTY_APPLIED: AppliedFilters = {
  search: "",
  status: "all",
  paymentStatus: "all",
  escrowStatus: "all",
};

export default function AdminOrdersPage() {
  return (
    <RequireAuth roles={ADMIN_ROLES}>
      <AdminOrders />
    </RequireAuth>
  );
}

function AdminOrders() {
  const [searchInput, setSearchInput] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [paymentFilter, setPaymentFilter] = useState<PaymentFilter>("all");
  const [escrowFilter, setEscrowFilter] = useState<EscrowFilter>("all");
  const [fromInput, setFromInput] = useState("");
  const [toInput, setToInput] = useState("");
  const [dateError, setDateError] = useState<string | null>(null);
  const [applied, setApplied] = useState<AppliedFilters>(EMPTY_APPLIED);

  const [page, setPage] = useState(1);
  const [items, setItems] = useState<Order[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | undefined>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiClientError | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  const [panel, setPanel] = useState<ActionPanel | null>(null);
  const [actionText, setActionText] = useState("");
  const [panelError, setPanelError] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);

  const requestIdRef = useRef(0);

  useEffect(() => {
    const requestId = ++requestIdRef.current;
    let cancelled = false;

    async function load(): Promise<void> {
      try {
        const result = await fetchAdminOrders({
          search: applied.search || undefined,
          status: applied.status === "all" ? undefined : applied.status,
          paymentStatus:
            applied.paymentStatus === "all"
              ? undefined
              : applied.paymentStatus,
          escrowStatus:
            applied.escrowStatus === "all" ? undefined : applied.escrowStatus,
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
            : new ApiClientError(500, "UNKNOWN", "Unable to load orders.")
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

  function closePanel() {
    setPanel(null);
    setActionText("");
    setPanelError(null);
  }

  function handleApplyFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isValidDateRange(fromInput, toInput)) {
      setDateError("The end date must be on or after the start date.");
      return;
    }
    setDateError(null);
    closePanel();
    setLoading(true);
    setPage(1);
    setApplied({
      search: searchInput.trim(),
      status: statusFilter,
      paymentStatus: paymentFilter,
      escrowStatus: escrowFilter,
      fromIso: dateInputToStartIso(fromInput),
      toIso: dateInputToEndIso(toInput),
    });
  }

  function resetFilters() {
    setSearchInput("");
    setStatusFilter("all");
    setPaymentFilter("all");
    setEscrowFilter("all");
    setFromInput("");
    setToInput("");
    setDateError(null);
    closePanel();
    setLoading(true);
    setPage(1);
    setApplied(EMPTY_APPLIED);
  }

  function openPanel(next: ActionPanel) {
    setPanel((current) => {
      if (
        current &&
        current.orderId === next.orderId &&
        current.kind === next.kind &&
        (current.kind !== "refund" ||
          (next.kind === "refund" &&
            current.decision === next.decision)) &&
        (current.kind !== "override" ||
          (next.kind === "override" &&
            current.overrideAction === next.overrideAction))
      ) {
        return null;
      }
      return next;
    });
    setActionText("");
    setPanelError(null);
  }

  function gatewayFailureMessage(error: unknown, fallback: string): string {
    if (!(error instanceof ApiClientError)) return fallback;
    if (error.status === 502) {
      return `${error.message} The payment gateway could not complete the refund, so no order or payment changes were made. You can retry once the gateway is available.`;
    }
    return error.message;
  }

  async function handleRefundDecision(
    order: Order,
    decision: "approved" | "rejected"
  ) {
    const parsed = adminRefundDecisionPayloadSchema.safeParse({
      decision,
      adminNote: actionText.trim() ? actionText.trim() : undefined,
    });
    if (!parsed.success) {
      setPanelError(
        parsed.error.issues[0]?.message ?? "Please check the admin note."
      );
      return;
    }

    setProcessing(true);
    setPanelError(null);
    try {
      await decideAdminRefund(order.id, parsed.data);
      toast.success(
        decision === "approved"
          ? `Refund approved for order #${order.orderNumber}. The buyer and seller were notified.`
          : `Refund request rejected for order #${order.orderNumber}. The buyer was notified.`
      );
      closePanel();
      reload();
    } catch (err) {
      const message = gatewayFailureMessage(
        err,
        "Could not resolve this refund request. Please try again."
      );
      setPanelError(message);
      toast.error(message);
    } finally {
      setProcessing(false);
    }
  }

  async function handleOverride(
    order: Order,
    overrideAction: "complete" | "refund"
  ) {
    const parsed = adminOrderOverridePayloadSchema.safeParse({
      action: overrideAction,
      reason: actionText,
    });
    if (!parsed.success) {
      setPanelError(
        parsed.error.issues[0]?.message ?? "Please provide an override reason."
      );
      return;
    }

    setProcessing(true);
    setPanelError(null);
    try {
      await adminOverrideOrder(order.id, parsed.data);
      toast.success(
        overrideAction === "complete"
          ? `Order #${order.orderNumber} was manually completed and escrow was released.`
          : `Order #${order.orderNumber} was manually refunded through the payment gateway.`
      );
      closePanel();
      reload();
    } catch (err) {
      const message = gatewayFailureMessage(
        err,
        "Could not apply the manual override. Please try again."
      );
      setPanelError(message);
      toast.error(message);
    } finally {
      setProcessing(false);
    }
  }

  const hasActiveFilters =
    applied.search !== "" ||
    applied.status !== "all" ||
    applied.paymentStatus !== "all" ||
    applied.escrowStatus !== "all" ||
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
        title="Orders"
        description="Search and filter all platform orders, resolve buyer refund requests through SSLCommerz, and manually override stalled single-party deliveries."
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
            <label htmlFor="admin-order-search" className="sr-only">
              Search orders
            </label>
            <input
              id="admin-order-search"
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search order number, order id, or buyer/seller name or email..."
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

        <div className="grid gap-3 border-t border-border pt-4 sm:grid-cols-2 lg:grid-cols-5">
          <label className="block text-xs font-semibold uppercase tracking-wider text-muted">
            Order status
            <select
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(event.target.value as StatusFilter)
              }
              className="mt-1.5 h-10 w-full rounded-xl border border-border bg-card px-3 text-sm font-medium normal-case tracking-normal text-foreground focus-visible:border-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/15"
            >
              <option value="all">Any status</option>
              {ORDER_STATUS_OPTIONS.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </label>

          <label className="block text-xs font-semibold uppercase tracking-wider text-muted">
            Payment status
            <select
              value={paymentFilter}
              onChange={(event) =>
                setPaymentFilter(event.target.value as PaymentFilter)
              }
              className="mt-1.5 h-10 w-full rounded-xl border border-border bg-card px-3 text-sm font-medium normal-case tracking-normal text-foreground focus-visible:border-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/15"
            >
              <option value="all">Any payment</option>
              {PAYMENT_STATUS_OPTIONS.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </label>

          <label className="block text-xs font-semibold uppercase tracking-wider text-muted">
            Escrow status
            <select
              value={escrowFilter}
              onChange={(event) =>
                setEscrowFilter(event.target.value as EscrowFilter)
              }
              className="mt-1.5 h-10 w-full rounded-xl border border-border bg-card px-3 text-sm font-medium normal-case tracking-normal text-foreground focus-visible:border-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/15"
            >
              <option value="all">Any escrow</option>
              {ESCROW_STATUS_OPTIONS.map((status) => (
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
          <Button type="submit" variant="primary">
            <Search className="h-4 w-4" aria-hidden="true" />
            Apply filters
          </Button>
          {hasActiveFilters ||
          searchInput ||
          statusFilter !== "all" ||
          paymentFilter !== "all" ||
          escrowFilter !== "all" ||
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
        <LoadingPanel label="Loading orders..." withSkeleton />
      ) : error ? (
        <section
          role="alert"
          className="rounded-3xl border border-red-200 bg-red-50 p-6 sm:p-8"
        >
          <h2 className="text-lg font-bold text-red-950">
            We couldn&apos;t load orders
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
            <Clock className="h-6 w-6" aria-hidden="true" />
          </span>
          <h2 className="mt-4 text-lg font-bold text-foreground">
            No orders found
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">
            {hasActiveFilters
              ? "No orders match these filters right now. Try clearing or widening the filters."
              : "Paid orders will appear here once buyers complete checkout."}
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
          {items.map((order) => {
            const item = order.itemSnapshot;
            const refundPending = order.refundRequest.status === "pending";
            const singlePartyDelivered =
              order.status === "delivered" &&
              order.sellerConfirmedDelivery !== order.buyerConfirmedDelivery &&
              order.paymentStatus === "paid";
            const refundOverrideEligible =
              order.escrowStatus === "held" &&
              order.payment?.status === "paid";
            const isPanelOpen = panel?.orderId === order.id;
            const panelForOrder = isPanelOpen ? panel : null;
            const isBusy = processing && isPanelOpen;
            const locationLabel = [
              order.shippingAddress.city,
              order.shippingAddress.address,
            ]
              .filter(Boolean)
              .join(", ");

            return (
              <li
                key={order.id}
                className="rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/dashboard/admin/orders/${order.id}`}
                        className="text-lg font-bold text-primary underline-offset-4 hover:underline"
                      >
                        Order #{order.orderNumber}
                      </Link>
                      <span className="text-xs text-muted">
                        Placed {formatDate(order.createdAt)}
                      </span>
                    </div>
                    <p className="mt-1 break-words text-sm font-semibold text-foreground">
                      {item.title}
                    </p>
                    <p className="mt-0.5 text-xs text-muted">
                      {item.categoryName} - Qty {item.quantity} -{" "}
                      {formatBdt(item.unitPrice)} each
                    </p>
                    <p className="mt-1 break-all font-mono text-[11px] text-muted">
                      Order ID: {order.id}
                    </p>
                  </div>
                  <p className="text-lg font-extrabold tracking-tight text-foreground">
                    {formatBdt(order.amount)}
                  </p>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <OrderStatusBadge status={order.status} />
                  <PaymentStatusBadge status={order.paymentStatus} />
                  <EscrowStatusBadge status={order.escrowStatus} />
                  <RefundStatusBadge status={order.refundRequest.status} />
                </div>

                <div className="mt-4 grid gap-4 lg:grid-cols-3">
                  <div className="rounded-2xl border border-border bg-card-muted/40 p-4 text-sm">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                      Parties
                    </p>
                    <p className="mt-2">
                      <span className="text-muted">Buyer: </span>
                      <span className="font-medium text-foreground">
                        {order.buyer?.name ?? "Buyer unavailable"}
                      </span>
                    </p>
                    <p className="mt-1">
                      <span className="text-muted">Seller: </span>
                      <span className="font-medium text-foreground">
                        {order.seller
                          ? order.seller.businessName
                            ? `${order.seller.businessName} (${order.seller.name})`
                            : order.seller.name
                          : "Seller unavailable"}
                      </span>
                    </p>
                    <p className="mt-1">
                      <span className="text-muted">Payment: </span>
                      <span className="font-medium text-foreground">
                        {order.payment?.method ?? "Not recorded"}
                      </span>
                    </p>
                  </div>

                  <div className="rounded-2xl border border-border bg-card-muted/40 p-4 text-sm">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                      Shipping &amp; delivery
                    </p>
                    <p className="mt-2 flex items-start gap-1.5 text-xs leading-relaxed text-muted">
                      <MapPin
                        className="mt-0.5 h-3.5 w-3.5 shrink-0"
                        aria-hidden="true"
                      />
                      <span>
                        {order.shippingAddress.recipientName},{" "}
                        {locationLabel} - {order.shippingAddress.phone}
                      </span>
                    </p>
                    <p className="mt-2 flex items-start gap-1.5 text-xs text-muted">
                      <Truck
                        className="mt-0.5 h-3.5 w-3.5 shrink-0"
                        aria-hidden="true"
                      />
                      <span>
                        Courier: {order.courierName ?? "Not added"} - Tracking:{" "}
                        {order.trackingNumber ?? "Not added"}
                      </span>
                    </p>
                    <div className="mt-2 space-y-1 text-xs">
                      <p
                        className={cn(
                          "flex items-center gap-1.5",
                          order.sellerConfirmedDelivery
                            ? "text-emerald-700"
                            : "text-muted"
                        )}
                      >
                        {order.sellerConfirmedDelivery ? (
                          <CheckCircle2
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                        ) : (
                          <Clock
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                        )}
                        Seller delivered:{" "}
                        {order.sellerConfirmedDelivery
                          ? (order.sellerDeliveredAt
                              ? formatDate(order.sellerDeliveredAt)
                              : "Yes")
                          : "No"}
                      </p>
                      <p
                        className={cn(
                          "flex items-center gap-1.5",
                          order.buyerConfirmedDelivery
                            ? "text-emerald-700"
                            : "text-muted"
                        )}
                      >
                        {order.buyerConfirmedDelivery ? (
                          <CheckCircle2
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                        ) : (
                          <Clock
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                        )}
                        Buyer received:{" "}
                        {order.buyerConfirmedDelivery
                          ? (order.buyerDeliveredAt
                              ? formatDate(order.buyerDeliveredAt)
                              : "Yes")
                          : "No"}
                      </p>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-border bg-card-muted/40 p-4 text-sm">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                      Refund &amp; override audit
                    </p>
                    {order.refundRequest.status !== "none" ? (
                      <div className="mt-2 space-y-1 text-xs leading-relaxed text-foreground">
                        <p>
                          <span className="text-muted">Request status: </span>
                          <span className="font-semibold capitalize">
                            {order.refundRequest.status}
                          </span>
                        </p>
                        {order.refundRequest.reason ? (
                          <p>
                            <span className="text-muted">Buyer reason: </span>
                            {order.refundRequest.reason}
                          </p>
                        ) : null}
                        {order.refundRequest.requestedAt ? (
                          <p className="text-muted">
                            Requested {formatDate(order.refundRequest.requestedAt)}
                          </p>
                        ) : null}
                        {order.refundRequest.adminNote ? (
                          <p>
                            <span className="text-muted">Admin note: </span>
                            {order.refundRequest.adminNote}
                          </p>
                        ) : null}
                        {order.refundRequest.resolvedAt ? (
                          <p className="text-muted">
                            Resolved {formatDate(order.refundRequest.resolvedAt)}
                          </p>
                        ) : null}
                      </div>
                    ) : (
                      <p className="mt-2 text-xs text-muted">
                        No refund request has been filed for this order.
                      </p>
                    )}
                    {order.payment?.refundRefId || order.payment?.refundedAt ? (
                      <p className="mt-2 break-all text-xs text-muted">
                        Gateway refund:{" "}
                        {order.payment?.refundRefId ?? "Reference unavailable"}
                        {order.payment?.refundedAt
                          ? ` on ${formatDate(order.payment.refundedAt)}`
                          : ""}
                      </p>
                    ) : null}
                    {order.adminOverride ? (
                      <div className="mt-2 rounded-xl border border-border bg-card p-2.5 text-xs leading-relaxed">
                        <p className="font-semibold text-foreground">
                          Admin override:{" "}
                          {order.adminOverride.action === "complete"
                            ? "manually completed"
                            : "manually refunded"}
                        </p>
                        <p className="mt-1 text-muted">
                          {order.adminOverride.reason}
                        </p>
                        <p className="mt-1 text-muted">
                          {formatDate(order.adminOverride.overriddenAt)}
                        </p>
                      </div>
                    ) : null}
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-4">
                  <Link
                    href={`/dashboard/admin/orders/${order.id}`}
                    className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-primary px-3.5 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/30"
                  >
                    View order details
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>

                  {refundPending ? (
                    <>
                      <Button
                        size="sm"
                        disabled={isBusy}
                        onClick={() =>
                          openPanel({
                            orderId: order.id,
                            kind: "refund",
                            decision: "approved",
                          })
                        }
                      >
                        <RotateCcw className="h-4 w-4" aria-hidden="true" />
                        Approve refund
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-danger"
                        disabled={isBusy}
                        onClick={() =>
                          openPanel({
                            orderId: order.id,
                            kind: "refund",
                            decision: "rejected",
                          })
                        }
                      >
                        <XCircle className="h-4 w-4" aria-hidden="true" />
                        Reject request
                      </Button>
                    </>
                  ) : null}

                  {singlePartyDelivered ? (
                    <>
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={isBusy || refundPending}
                        title={
                          refundPending
                            ? "Resolve the pending refund request before completing this order."
                            : undefined
                        }
                        onClick={() =>
                          openPanel({
                            orderId: order.id,
                            kind: "override",
                            overrideAction: "complete",
                          })
                        }
                      >
                        <CheckCircle2
                          className="h-4 w-4"
                          aria-hidden="true"
                        />
                        Override: complete
                      </Button>
                      {refundOverrideEligible ? (
                        <Button
                          size="sm"
                          variant="danger"
                          disabled={isBusy}
                          onClick={() =>
                            openPanel({
                              orderId: order.id,
                              kind: "override",
                              overrideAction: "refund",
                            })
                          }
                        >
                          <RotateCcw
                            className="h-4 w-4"
                            aria-hidden="true"
                          />
                          Override: refund
                        </Button>
                      ) : null}
                    </>
                  ) : null}
                </div>

                {panelForOrder ? (
                  <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-4">
                    <p className="flex items-start gap-2 text-sm font-medium text-amber-950">
                      <ShieldAlert
                        className="mt-0.5 h-4 w-4 shrink-0"
                        aria-hidden="true"
                      />
                      <span>
                        {panelForOrder.kind === "refund"
                          ? panelForOrder.decision === "approved"
                            ? `Approve refund for order #${order.orderNumber}? The SSLCommerz Refund API will be called. Only after verified gateway success will the order, payment, and escrow be marked refunded and both parties notified. If the gateway fails, nothing is changed.`
                            : `Reject the refund request for order #${order.orderNumber}? The buyer and seller are notified, delivery confirmations resume, and escrow remains held.`
                          : panelForOrder.overrideAction === "complete"
                            ? `Manually complete order #${order.orderNumber}? Escrow will be released to the seller and both parties notified with the reason below.`
                            : `Manually refund order #${order.orderNumber}? The SSLCommerz Refund API will be called. Only after verified gateway success will the order, payment, and escrow be marked refunded and both parties notified. If the gateway fails, nothing is changed.`}
                      </span>
                    </p>
                    <label
                      htmlFor={`admin-order-action-${order.id}`}
                      className="mt-3 block text-xs font-semibold uppercase tracking-wider text-amber-800"
                    >
                      {panelForOrder.kind === "refund"
                        ? "Admin note (optional, included in notifications)"
                        : "Override reason (required)"}
                    </label>
                    <Textarea
                      id={`admin-order-action-${order.id}`}
                      rows={2}
                      maxLength={500}
                      value={actionText}
                      onChange={(event) => {
                        setActionText(event.target.value);
                        if (panelError) setPanelError(null);
                      }}
                      placeholder={
                        panelForOrder.kind === "refund"
                          ? "Optional note for the buyer and seller."
                          : "Explain why this order is being completed or refunded."
                      }
                      invalid={Boolean(panelError)}
                      className="mt-1.5"
                    />
                    {panelError ? (
                      <p
                        role="alert"
                        className="mt-2 rounded-xl border border-red-200 bg-red-50 p-2.5 text-sm leading-relaxed text-red-900"
                      >
                        {panelError}
                      </p>
                    ) : null}
                    <div className="mt-3 flex flex-wrap gap-2">
                      {panelForOrder.kind === "refund" ? (
                        <Button
                          size="sm"
                          variant={
                            panelForOrder.decision === "approved"
                              ? "primary"
                              : "outline"
                          }
                          loading={isBusy}
                          onClick={() =>
                            void handleRefundDecision(
                              order,
                              panelForOrder.decision
                            )
                          }
                        >
                          {panelForOrder.decision === "approved" ? (
                            <RotateCcw
                              className="h-4 w-4"
                              aria-hidden="true"
                            />
                          ) : (
                            <XCircle
                              className="h-4 w-4"
                              aria-hidden="true"
                            />
                          )}
                          {isBusy
                            ? "Processing..."
                            : panelForOrder.decision === "approved"
                              ? "Confirm refund approval"
                              : "Confirm rejection"}
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant={
                            panelForOrder.overrideAction === "complete"
                              ? "secondary"
                              : "danger"
                          }
                          loading={isBusy}
                          onClick={() =>
                            void handleOverride(
                              order,
                              panelForOrder.overrideAction
                            )
                          }
                        >
                          {panelForOrder.overrideAction === "complete" ? (
                            <CheckCircle2
                              className="h-4 w-4"
                              aria-hidden="true"
                            />
                          ) : (
                            <RotateCcw
                              className="h-4 w-4"
                              aria-hidden="true"
                            />
                          )}
                          {isBusy
                            ? "Processing..."
                            : panelForOrder.overrideAction === "complete"
                              ? "Confirm manual completion"
                              : "Confirm manual refund"}
                        </Button>
                      )}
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
            {meta.total === 1 ? "order" : "orders"}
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
    </>
  );
}
