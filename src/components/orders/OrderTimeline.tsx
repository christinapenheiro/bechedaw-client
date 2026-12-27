import {
  Check,
  CircleDot,
  Clock,
  MinusCircle,
  RotateCcw,
  Truck,
} from "lucide-react";
import { cn, formatDate } from "@/lib/utils";
import type { Order } from "@/types";

type StepState = "done" | "current" | "upcoming" | "skipped";

interface TimelineStep {
  key: string;
  title: string;
  description: string;
  state: StepState;
  timestamp: string | null;
}

function buildSteps(order: Order): TimelineStep[] {
  const refunded = order.status === "refunded";
  const completed =
    order.status === "completed" || order.escrowStatus === "released";

  const shippedEvidence =
    Boolean(order.courierName) ||
    Boolean(order.trackingNumber) ||
    ["shipped", "delivered", "completed"].includes(order.status) ||
    order.sellerConfirmedDelivery ||
    order.buyerConfirmedDelivery;

  const shippingDescription = order.courierName || order.trackingNumber
    ? [
        order.courierName ? `Courier: ${order.courierName}` : null,
        order.trackingNumber ? `Tracking: ${order.trackingNumber}` : null,
      ]
        .filter(Boolean)
        .join(" · ")
    : "The seller dispatches the item to the shipping address.";

  const steps: TimelineStep[] = [
    {
      key: "placed",
      title: "Order placed",
      description: completed
        ? "Both sides confirmed delivery and the order is complete."
        : "Payment was verified and the order is protected by escrow.",
      state: "done",
      timestamp: order.createdAt,
    },
    {
      key: "shipped",
      title: "Shipped",
      description: shippedEvidence
        ? shippingDescription
        : refunded
          ? "The order was refunded before dispatch."
          : "Awaiting the seller to mark the item as shipped.",
      state: shippedEvidence
        ? "done"
        : refunded
          ? "skipped"
          : order.status === "confirmed"
            ? "current"
            : "upcoming",
      timestamp: null,
    },
    {
      key: "seller-delivered",
      title: "Seller confirmed delivery",
      description: order.sellerConfirmedDelivery
        ? "The seller marked the item as shipped and delivered."
        : refunded
          ? "Not needed after the refund."
          : "The seller confirms once the item has been dispatched and delivered.",
      state: order.sellerConfirmedDelivery
        ? "done"
        : refunded
          ? "skipped"
          : "upcoming",
      timestamp: order.sellerDeliveredAt,
    },
    {
      key: "buyer-delivered",
      title: "Buyer confirmed receipt",
      description: order.buyerConfirmedDelivery
        ? "The buyer confirmed the item was received."
        : refunded
          ? "Not needed after the refund."
          : "The buyer confirms once the physical item arrives.",
      state: order.buyerConfirmedDelivery
        ? "done"
        : refunded
          ? "skipped"
          : "upcoming",
      timestamp: order.buyerDeliveredAt,
    },
  ];

  if (refunded) {
    const resolvedAt =
      order.refundRequest.resolvedAt ??
      order.adminOverride?.overriddenAt ??
      order.payment?.refundedAt ??
      order.updatedAt;
    const refundReason = order.adminOverride?.reason ?? order.refundRequest.reason;
    steps.push({
      key: "refunded",
      title: "Refund completed",
      description: refundReason
        ? `The payment was refunded through the original payment method. Reason: ${refundReason}`
        : "The payment was refunded through the original payment method.",
      state: "done",
      timestamp: resolvedAt,
    });
  } else {
    const releasedAt =
      order.escrowReleasedAt ?? (completed ? order.updatedAt : null);
    steps.push({
      key: "completed",
      title: "Order completed & escrow released",
      description: completed
        ? order.adminOverride?.action === "complete"
          ? `An administrator completed the order after reviewing the stalled delivery. Escrow funds were released to the seller. Reason: ${order.adminOverride.reason}`
          : "Both buyer and seller confirmed delivery. Escrow funds were released to the seller."
        : order.status === "delivered"
          ? "One confirmation is recorded. Waiting for the other side to confirm delivery."
          : "Both delivery confirmations are needed to complete the order and release escrow.",
      state: completed
        ? "done"
        : order.status === "delivered"
          ? "current"
          : "upcoming",
      timestamp: releasedAt,
    });
  }

  return steps;
}

function StepIcon({ state }: { state: StepState }) {
  if (state === "done") {
    return (
      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 ring-4 ring-card">
        <Check className="h-4 w-4" aria-hidden="true" />
      </span>
    );
  }
  if (state === "current") {
    return (
      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-primary ring-4 ring-card">
        <CircleDot className="h-4 w-4" aria-hidden="true" />
      </span>
    );
  }
  if (state === "skipped") {
    return (
      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-card-muted text-muted ring-4 ring-card">
        <MinusCircle className="h-4 w-4" aria-hidden="true" />
      </span>
    );
  }
  return (
    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-card-muted text-muted ring-4 ring-card">
      <Clock className="h-4 w-4" aria-hidden="true" />
    </span>
  );
}

export function OrderTimeline({ order }: { order: Order }) {
  const steps = buildSteps(order);

  return (
    <section
      aria-labelledby="order-timeline-heading"
      className="rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2
          id="order-timeline-heading"
          className="flex items-center gap-2 text-base font-bold text-foreground"
        >
          {order.status === "refunded" ? (
            <RotateCcw className="h-4 w-4 text-primary" aria-hidden="true" />
          ) : (
            <Truck className="h-4 w-4 text-primary" aria-hidden="true" />
          )}
          Order timeline
        </h2>
        <span className="text-xs text-muted">
          Last updated {formatDate(order.updatedAt)}
        </span>
      </div>

      <ol className="mt-5 space-y-0">
        {steps.map((step, index) => {
          const isLast = index === steps.length - 1;
          return (
            <li key={step.key} className="relative flex gap-3.5 pb-5 last:pb-0">
              {!isLast ? (
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute left-4 top-8 h-[calc(100%-2rem)] w-px",
                    step.state === "done" ? "bg-emerald-200" : "bg-border"
                  )}
                />
              ) : null}
              <StepIcon state={step.state} />
              <div className="min-w-0 flex-1 pt-1">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                  <h3
                    className={cn(
                      "text-sm font-bold",
                      step.state === "skipped"
                        ? "text-muted line-through"
                        : "text-foreground"
                    )}
                  >
                    {step.title}
                  </h3>
                  {step.timestamp ? (
                    <span className="text-xs text-muted">
                      {formatDate(step.timestamp)}
                    </span>
                  ) : null}
                </div>
                <p className="mt-1 break-words text-sm leading-relaxed text-muted">
                  {step.description}
                </p>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
