import Link from "next/link";
import { ArrowRight, Package } from "lucide-react";
import { OrderStatusBadge } from "@/components/orders/OrderBadges";
import { formatBdt, formatDate } from "@/lib/utils";
import type { Order } from "@/types";

interface DashboardRecentOrdersProps {
  orders: Order[];
  perspective: "buyer" | "seller";
  detailBasePath: string;
  emptyTitle: string;
  emptyMessage: string;
  emptyAction?: { href: string; label: string };
}

/**
 * Compact list of recent orders/sales for dashboard overview cards. Shows the
 * counterparty name and the relevant BDT amount for the viewer's perspective.
 */
export function DashboardRecentOrders({
  orders,
  perspective,
  detailBasePath,
  emptyTitle,
  emptyMessage,
  emptyAction,
}: DashboardRecentOrdersProps) {
  if (orders.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border bg-card-muted/40 px-4 py-8 text-center">
        <Package className="h-6 w-6 text-muted" aria-hidden="true" />
        <p className="text-sm font-semibold text-foreground">{emptyTitle}</p>
        <p className="max-w-sm text-xs leading-relaxed text-muted">
          {emptyMessage}
        </p>
        {emptyAction ? (
          <Link
            href={emptyAction.href}
            className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            {emptyAction.label}
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        ) : null}
      </div>
    );
  }

  return (
    <ul className="divide-y divide-border">
      {orders.map((order) => {
        const item = order.itemSnapshot;
        const partyName =
          perspective === "buyer"
            ? (order.seller?.businessName ??
              order.seller?.name ??
              "Bechedaw seller")
            : (order.buyer?.name ?? "Bechedaw buyer");
        const partyLabel = perspective === "buyer" ? "Seller" : "Buyer";
        const displayAmount =
          perspective === "buyer" ? order.amount : order.sellerPayoutAmount;

        return (
          <li key={order.id}>
            <Link
              href={`${detailBasePath}/${encodeURIComponent(order.id)}`}
              className="group flex items-center gap-3 py-3 first:pt-0 last:pb-0 focus-visible:outline-none"
            >
              <span
                aria-hidden="true"
                className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-primary/10 bg-cover bg-center text-primary"
                style={
                  item.image
                    ? {
                        backgroundImage: `url("${item.image.replace(/"/g, "%22")}")`,
                      }
                    : undefined
                }
              >
                {!item.image ? <Package className="h-5 w-5" /> : null}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-foreground group-hover:text-primary">
                  {item.title}
                </p>
                <p className="mt-0.5 truncate text-[11px] text-muted">
                  {order.orderNumber} · {partyLabel}: {partyName}
                </p>
                <p className="mt-0.5 text-[11px] text-muted">
                  {formatDate(order.createdAt)}
                </p>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1">
                <span className="text-sm font-bold text-foreground">
                  {formatBdt(displayAmount)}
                </span>
                <OrderStatusBadge status={order.status} />
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
