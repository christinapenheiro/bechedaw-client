"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  CreditCard,
  MapPin,
  Package,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Truck,
} from "lucide-react";
import { useAuthProfile } from "@/components/auth/RequireAuth";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { OrderActionsPanel } from "@/components/orders/OrderActionsPanel";
import {
  EscrowStatusBadge,
  ItemPlaceholder,
  OrderStatusBadge,
  PaymentStatusBadge,
  RefundStatusBadge,
} from "@/components/orders/OrderBadges";
import { OrderTimeline } from "@/components/orders/OrderTimeline";
import { OrderReviewSection } from "@/components/reviews/OrderReviewSection";
import { Button } from "@/components/ui/button";
import { LoadingPanel } from "@/components/ui/loading-panel";
import { ApiClientError } from "@/lib/api";
import { cn, formatBdt, formatDate } from "@/lib/utils";
import { LISTING_CONDITION_LABELS } from "@/schemas/listing";
import { fetchOrderDetail } from "@/services/orders";
import type { Order, RefundRequestStatus } from "@/types";

const BACK_LINK_CLASSES =
  "inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 text-sm font-semibold text-foreground transition-colors hover:bg-card-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25";

const REFUND_STATUS_LABELS: Record<RefundRequestStatus, string> = {
  none: "No refund requested",
  pending: "Pending admin review",
  approved: "Approved",
  rejected: "Rejected",
};

const PAYMENT_STATUS_LABELS = {
  pending: "Pending",
  paid: "Paid",
  failed: "Failed",
  cancelled: "Cancelled",
  refunded: "Refunded",
} as const;

interface OrderDetailViewProps {
  orderId: string;
  backHref: string;
  backLabel: string;
}

interface OrderDetailRouteProps {
  backHref: string;
  backLabel: string;
}

interface DetailLoadState {
  orderId: string;
  order: Order | null;
  error: ApiClientError | null;
}

function DetailRow({
  label,
  value,
  strong = false,
}: {
  label: string;
  value: string;
  strong?: boolean;
}) {
  return (
    <div className="min-w-0">
      <dt className="text-xs font-semibold uppercase tracking-wider text-muted">
        {label}
      </dt>
      <dd
        className={cn(
          "mt-0.5 break-words text-sm text-foreground",
          strong ? "font-bold" : "font-semibold"
        )}
      >
        {value}
      </dd>
    </div>
  );
}

function ConfirmationStatus({
  label,
  confirmed,
  timestamp,
}: {
  label: string;
  confirmed: boolean;
  timestamp: string | null;
}) {
  return (
    <div
      className={cn(
        "flex items-start gap-2.5 rounded-2xl border p-3.5",
        confirmed
          ? "border-emerald-200 bg-emerald-50/70 text-emerald-900"
          : "border-border bg-card-muted/40 text-muted"
      )}
    >
      {confirmed ? (
        <CheckCircle2
          className="mt-0.5 h-4 w-4 shrink-0"
          aria-hidden="true"
        />
      ) : (
        <Clock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      )}
      <div className="min-w-0">
        <p className="text-sm font-semibold">{label}</p>
        <p className="mt-0.5 text-xs">
          {confirmed
            ? timestamp
              ? `Confirmed ${formatDate(timestamp)}`
              : "Confirmed"
            : "Waiting for confirmation"}
        </p>
      </div>
    </div>
  );
}

export function OrderDetailRoute({
  backHref,
  backLabel,
}: OrderDetailRouteProps) {
  const params = useParams<{ id?: string | string[] }>();
  const rawId = Array.isArray(params?.id) ? params.id[0] : params?.id;
  const orderId = typeof rawId === "string" ? rawId.trim() : "";

  if (!orderId) {
    return (
      <>
        <DashboardHeader
          title="Order details"
          description="We couldn't read this order reference."
          actions={
            <Link href={backHref} className={BACK_LINK_CLASSES}>
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              {backLabel}
            </Link>
          }
        />
        <section
          role="alert"
          className="rounded-3xl border border-red-200 bg-red-50 p-6 sm:p-8"
        >
          <h2 className="text-lg font-bold text-red-950">
            This order reference is invalid
          </h2>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-red-900">
            Return to your list and choose an order to open its details.
          </p>
        </section>
      </>
    );
  }

  return (
    <OrderDetailView
      orderId={orderId}
      backHref={backHref}
      backLabel={backLabel}
    />
  );
}

export function OrderDetailView({
  orderId,
  backHref,
  backLabel,
}: OrderDetailViewProps) {
  const { profile } = useAuthProfile();
  const [state, setState] = useState<DetailLoadState | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function load(): Promise<void> {
      try {
        const order = await fetchOrderDetail(orderId);
        if (cancelled) return;
        setState({ orderId, order, error: null });
      } catch (err) {
        if (cancelled) return;
        setState({
          orderId,
          order: null,
          error:
            err instanceof ApiClientError
              ? err
              : new ApiClientError(
                  500,
                  "UNKNOWN",
                  "Unable to load this order right now."
                ),
        });
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [orderId, reloadToken]);

  const current = state?.orderId === orderId ? state : null;
  const loading = !current;
  const error = current?.error ?? null;
  const order = current?.order ?? null;

  function reload(): void {
    setState(null);
    setReloadToken((token) => token + 1);
  }

  function handleOrderUpdated(updated: Order): void {
    setState((previous) =>
      previous && previous.orderId === orderId
        ? { ...previous, order: updated, error: null }
        : previous
    );
  }

  const backLink = (
    <Link href={backHref} className={BACK_LINK_CLASSES}>
      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
      {backLabel}
    </Link>
  );

  if (loading) {
    return <OrderDetailSkeleton backHref={backHref} backLabel={backLabel} />;
  }

  if (error || !order) {
    const status = error?.status ?? null;
    const heading =
      status === 404 || status === 400
        ? "Order not found"
        : status === 403
          ? "You can't view this order"
          : "We couldn't load this order";
    const showRetry =
      status === null || status >= 500 || status === 429;

    return (
      <>
        <DashboardHeader
          title="Order details"
          description="We couldn't open this order."
          actions={backLink}
        />
        <section
          role="alert"
          className="rounded-3xl border border-red-200 bg-red-50 p-6 sm:p-8"
        >
          <h2 className="text-lg font-bold text-red-950">{heading}</h2>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-red-900">
            {error?.message ??
              "Unable to load this order right now. Please try again."}
          </p>
          {showRetry ? (
            <Button variant="outline" className="mt-5" onClick={reload}>
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Try again
            </Button>
          ) : null}
        </section>
      </>
    );
  }

  const isBuyer = profile.id === order.buyerId;
  const isSeller =
    profile.id === order.sellerId && profile.role === "seller";
  const item = order.itemSnapshot;
  const commissionPercent = Number((order.commissionRate * 100).toFixed(2));
  const sellerDisplay = order.seller
    ? order.seller.businessName
      ? `${order.seller.businessName} (${order.seller.name})`
      : order.seller.name
    : "Seller";
  const hasRefundDetails =
    order.refundRequest.status !== "none" ||
    Boolean(order.adminOverride) ||
    Boolean(order.payment?.refundRefId);

  return (
    <>
      <DashboardHeader
        badge={
          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-primary">
            <Package className="h-3.5 w-3.5" aria-hidden="true" />
            Order details
          </span>
        }
        title={`Order #${order.orderNumber}`}
        description={`Placed ${formatDate(order.createdAt)} · ${
          isBuyer
            ? "Buyer view"
            : isSeller
              ? "Seller view"
              : "Read-only view"
        }`}
        actions={backLink}
      />

      <div className="mb-6 flex flex-wrap items-center gap-2">
        <OrderStatusBadge status={order.status} />
        <PaymentStatusBadge status={order.paymentStatus} />
        <EscrowStatusBadge status={order.escrowStatus} />
        <RefundStatusBadge status={order.refundRequest.status} />
      </div>

      {order.refundRequest.status === "pending" ? (
        <div className="mb-6 flex items-start gap-2.5 rounded-3xl border border-amber-200 bg-amber-50 p-4 text-sm leading-relaxed text-amber-900 sm:p-5">
          <Clock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>
            <span className="font-semibold">Refund request pending.</span> The
            buyer requested a refund
            {order.refundRequest.requestedAt
              ? ` on ${formatDate(order.refundRequest.requestedAt)}`
              : ""}
            . Delivery confirmations are paused until an admin resolves the
            request.
          </p>
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0 space-y-6">
          <section className="rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-6">
            <h2 className="text-base font-bold text-foreground">
              Item details
            </h2>
            <div className="mt-4 flex flex-col gap-4 sm:flex-row">
              <div
                role="img"
                aria-label={`${item.title} image`}
                className="flex h-40 w-full shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-border bg-primary/10 bg-cover bg-center text-primary sm:h-28 sm:w-28"
                style={
                  item.image
                    ? {
                        backgroundImage: `url("${item.image.replace(/"/g, "%22")}")`,
                      }
                    : undefined
                }
              >
                {!item.image ? (
                  <ItemPlaceholder className="h-8 w-8" />
                ) : null}
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="break-words text-base font-bold text-foreground">
                  {item.title}
                </h3>
                <p className="mt-1 text-xs text-muted">
                  {item.categoryName} · {LISTING_CONDITION_LABELS[item.condition]}
                </p>
              </div>
            </div>

            <dl className="mt-5 grid gap-4 rounded-2xl border border-border bg-card-muted/50 p-4 sm:grid-cols-2">
              <DetailRow label="Unit price" value={formatBdt(item.unitPrice)} />
              <DetailRow label="Quantity" value={String(item.quantity)} />
              <DetailRow
                label="Order total"
                value={formatBdt(order.amount)}
                strong
              />
              {isSeller ? (
                <>
                  <DetailRow
                    label={`Platform commission (${commissionPercent}%)`}
                    value={formatBdt(order.commissionAmount)}
                  />
                  <DetailRow
                    label="Seller payout"
                    value={formatBdt(order.sellerPayoutAmount)}
                    strong
                  />
                </>
              ) : null}
            </dl>
          </section>

          <OrderTimeline order={order} />

          <section className="rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-6">
            <h2 className="text-base font-bold text-foreground">
              Shipping &amp; delivery
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-border bg-card-muted/40 p-4">
                <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted">
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  Shipping address
                </h3>
                <address className="mt-2 space-y-0.5 text-sm not-italic leading-relaxed text-foreground">
                  <p className="font-semibold">
                    {order.shippingAddress.recipientName}
                  </p>
                  <p>{order.shippingAddress.address}</p>
                  <p>{order.shippingAddress.city}</p>
                  <p className="text-muted">{order.shippingAddress.phone}</p>
                </address>
              </div>

              <div className="rounded-2xl border border-border bg-card-muted/40 p-4">
                <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted">
                  <Truck className="h-3.5 w-3.5" aria-hidden="true" />
                  Dispatch
                </h3>
                <dl className="mt-3 space-y-2 text-sm">
                  <div className="flex justify-between gap-3">
                    <dt className="text-muted">Buyer</dt>
                    <dd className="text-right font-medium text-foreground">
                      {order.buyer?.name ?? "Buyer"}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-muted">Seller</dt>
                    <dd className="text-right font-medium text-foreground">
                      {sellerDisplay}
                    </dd>
                  </div>
                  {order.seller ? (
                    <div className="flex justify-between gap-3">
                      <dt className="text-muted">Seller trust</dt>
                      <dd className="text-right font-medium text-foreground">
                        {order.seller.ratingCount > 0
                          ? `${order.seller.ratingAverage.toFixed(1)} / 5 (${order.seller.ratingCount} ${order.seller.ratingCount === 1 ? "review" : "reviews"})`
                          : "No reviews yet"}
                      </dd>
                    </div>
                  ) : null}
                  <div className="flex justify-between gap-3">
                    <dt className="text-muted">Courier</dt>
                    <dd className="text-right font-medium text-foreground">
                      {order.courierName ?? "Not added yet"}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-muted">Tracking</dt>
                    <dd className="break-all text-right font-medium text-foreground">
                      {order.trackingNumber ?? "Not added yet"}
                    </dd>
                  </div>
                </dl>
              </div>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <ConfirmationStatus
                label="Seller confirmed delivery"
                confirmed={order.sellerConfirmedDelivery}
                timestamp={order.sellerDeliveredAt}
              />
              <ConfirmationStatus
                label="Buyer confirmed receipt"
                confirmed={order.buyerConfirmedDelivery}
                timestamp={order.buyerDeliveredAt}
              />
            </div>
          </section>

          {hasRefundDetails ? (
            <section className="rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-6">
              <h2 className="flex items-center gap-2 text-base font-bold text-foreground">
                <RotateCcw
                  className="h-4 w-4 text-primary"
                  aria-hidden="true"
                />
                Refund &amp; dispute details
              </h2>
              <dl className="mt-4 space-y-3 rounded-2xl border border-border bg-card-muted/50 p-4">
                {order.refundRequest.status !== "none" ? (
                  <>
                    <DetailRow
                      label="Refund request status"
                      value={REFUND_STATUS_LABELS[order.refundRequest.status]}
                    />
                    {order.refundRequest.reason ? (
                      <DetailRow
                        label="Buyer's reason"
                        value={order.refundRequest.reason}
                      />
                    ) : null}
                    {order.refundRequest.requestedAt ? (
                      <DetailRow
                        label="Requested"
                        value={formatDate(order.refundRequest.requestedAt)}
                      />
                    ) : null}
                    {order.refundRequest.resolvedAt ? (
                      <DetailRow
                        label="Resolved"
                        value={formatDate(order.refundRequest.resolvedAt)}
                      />
                    ) : null}
                    {order.refundRequest.adminNote ? (
                      <DetailRow
                        label="Admin note"
                        value={order.refundRequest.adminNote}
                      />
                    ) : null}
                  </>
                ) : null}
                {order.payment?.refundRefId ? (
                  <DetailRow
                    label="Gateway refund reference"
                    value={order.payment.refundRefId}
                  />
                ) : null}
                {order.payment?.refundedAt ? (
                  <DetailRow
                    label="Refunded"
                    value={formatDate(order.payment.refundedAt)}
                  />
                ) : null}
                {order.adminOverride ? (
                  <>
                    <DetailRow
                      label="Admin override"
                      value={
                        order.adminOverride.action === "complete"
                          ? "Manually completed delivery"
                          : "Manually refunded"
                      }
                    />
                    <DetailRow
                      label="Override reason"
                      value={order.adminOverride.reason}
                    />
                    <DetailRow
                      label="Override date"
                      value={formatDate(order.adminOverride.overriddenAt)}
                    />
                  </>
                ) : null}
              </dl>
            </section>
          ) : null}

          {isBuyer && order.status === "completed" ? (
            <OrderReviewSection key={order.id} orderId={order.id} />
          ) : null}
        </div>

        <div className="order-first min-w-0 space-y-6 lg:order-none">
          <OrderActionsPanel
            order={order}
            isBuyer={isBuyer}
            isSeller={isSeller}
            onOrderUpdated={handleOrderUpdated}
            onRefresh={reload}
          />

          <section className="rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-6">
            <h2 className="flex items-center gap-2 text-base font-bold text-foreground">
              <CreditCard className="h-4 w-4 text-primary" aria-hidden="true" />
              Payment &amp; escrow
            </h2>
            {order.payment ? (
              <dl className="mt-4 space-y-3">
                <DetailRow
                  label="Transaction ID"
                  value={order.payment.transactionId}
                />
                <DetailRow label="Method" value={order.payment.method} />
                <DetailRow
                  label="Amount"
                  value={formatBdt(order.payment.amount)}
                />
                <DetailRow
                  label="Payment status"
                  value={PAYMENT_STATUS_LABELS[order.payment.status]}
                />
                <DetailRow
                  label="Escrow"
                  value={
                    order.escrowStatus === "held"
                      ? "Held until both confirmations"
                      : order.escrowStatus === "released"
                        ? `Released${order.escrowReleasedAt ? ` on ${formatDate(order.escrowReleasedAt)}` : ""}`
                        : "Refunded to the buyer"
                  }
                />
                {order.payment.refundRefId ? (
                  <DetailRow
                    label="Refund reference"
                    value={order.payment.refundRefId}
                  />
                ) : null}
              </dl>
            ) : (
              <p className="mt-3 text-sm leading-relaxed text-muted">
                Payment details are not available for this order.
              </p>
            )}
            <div className="mt-4 flex items-start gap-2 rounded-2xl bg-card-muted/60 p-3 text-xs leading-relaxed text-muted">
              <ShieldCheck
                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary"
                aria-hidden="true"
              />
              <span>
                Payments are verified server-side in BDT. Escrow stays held
                until both the buyer and seller confirm delivery.
              </span>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}

export function OrderDetailSkeleton({
  backHref,
  backLabel,
}: {
  backHref: string;
  backLabel: string;
}) {
  return (
    <>
      <DashboardHeader
        title="Order details"
        description="Loading your order…"
        actions={
          <Link href={backHref} className={BACK_LINK_CLASSES}>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            {backLabel}
          </Link>
        }
      />
      <LoadingPanel label="Loading order…" withSkeleton />
    </>
  );
}
