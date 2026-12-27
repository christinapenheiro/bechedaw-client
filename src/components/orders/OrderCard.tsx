import Link from "next/link";
import { ArrowRight, MapPin, Package } from "lucide-react";
import {
  EscrowStatusBadge,
  ItemPlaceholder,
  OrderStatusBadge,
  PaymentStatusBadge,
  RefundStatusBadge,
} from "@/components/orders/OrderBadges";
import { formatBdt, formatDate } from "@/lib/utils";
import { LISTING_CONDITION_LABELS } from "@/schemas/listing";
import type { Order } from "@/types";

interface OrderCardProps {
  order: Order;
  perspective: "buyer" | "seller";
  detailHref: string;
}

function getNextStep(
  order: Order,
  perspective: "buyer" | "seller"
): string {
  if (order.refundRequest.status === "pending") {
    return "Refund request submitted — waiting for an admin decision.";
  }
  if (order.status === "refunded" || order.paymentStatus === "refunded") {
    return "Refund completed through the original payment method.";
  }
  if (order.status === "completed") {
    return perspective === "buyer"
      ? "Completed — you can leave a review from the order details."
      : "Completed — escrow funds have been released.";
  }

  if (perspective === "buyer") {
    if (order.buyerConfirmedDelivery) {
      return "You confirmed receipt — waiting for the seller to confirm delivery.";
    }
    if (order.status === "delivered") {
      return "Confirm receipt to complete the order and release escrow.";
    }
    return "Confirm receipt once the item arrives.";
  }

  if (order.sellerConfirmedDelivery) {
    return "Delivery confirmed — waiting for the buyer to confirm receipt.";
  }
  if (order.status === "confirmed") {
    return "Mark the order as shipped, then confirm delivery.";
  }
  if (order.status === "delivered") {
    return "The buyer confirmed receipt — confirm delivery to complete the order.";
  }
  return "Confirm delivery once the item has been dispatched.";
}

export function OrderCard({ order, perspective, detailHref }: OrderCardProps) {
  const item = order.itemSnapshot;
  const partyName =
    perspective === "buyer"
      ? (order.seller?.businessName ?? order.seller?.name ?? "Seller")
      : (order.buyer?.name ?? "Buyer");
  const partyLabel = perspective === "buyer" ? "Seller" : "Buyer";
  const locationLabel = [order.shippingAddress.city, order.shippingAddress.address]
    .filter(Boolean)
    .join(", ");

  return (
    <article className="rounded-3xl border border-border bg-card p-5 shadow-sm transition-colors hover:border-primary/30 sm:p-6">
      <div className="flex flex-col gap-5 sm:flex-row">
        <div
          role="img"
          aria-label={`${item.title} image`}
          className="flex h-40 w-full shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-border bg-primary/10 bg-cover bg-center text-primary sm:h-28 sm:w-28"
          style={
            item.image
              ? { backgroundImage: `url("${item.image.replace(/"/g, "%22")}")` }
              : undefined
          }
        >
          {!item.image ? (
            <ItemPlaceholder className="h-8 w-8" />
          ) : null}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                Order #{order.orderNumber}
              </p>
              <h2 className="mt-1 line-clamp-2 text-base font-bold leading-snug text-foreground">
                {item.title}
              </h2>
              <p className="mt-1 text-xs text-muted">
                {item.categoryName} · {LISTING_CONDITION_LABELS[item.condition]} ·
                Qty {item.quantity} × {formatBdt(item.unitPrice)}
              </p>
            </div>
            <p className="shrink-0 text-lg font-extrabold tracking-tight text-foreground">
              {formatBdt(order.amount)}
            </p>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <OrderStatusBadge status={order.status} />
            <PaymentStatusBadge status={order.paymentStatus} />
            <EscrowStatusBadge status={order.escrowStatus} />
            <RefundStatusBadge status={order.refundRequest.status} />
          </div>

          <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
            <span>
              {partyLabel}:{" "}
              <span className="font-medium text-foreground">{partyName}</span>
            </span>
            <span>Placed {formatDate(order.createdAt)}</span>
            <span className="inline-flex min-w-0 items-center gap-1">
              <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{locationLabel}</span>
            </span>
          </p>

          <p className="mt-3 rounded-xl bg-card-muted/70 px-3 py-2 text-sm leading-relaxed text-muted">
            {getNextStep(order, perspective)}
          </p>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
            <span className="inline-flex items-center gap-1.5 text-xs text-muted">
              <Package className="h-3.5 w-3.5" aria-hidden="true" />
              {order.payment?.transactionId ?? order.orderNumber}
            </span>
            <Link
              href={detailHref}
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-primary px-3.5 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/30"
            >
              View order
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
