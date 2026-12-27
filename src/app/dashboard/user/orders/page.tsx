"use client";

import Link from "next/link";
import { Compass, MessageSquareQuote, Package } from "lucide-react";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { OrdersListView } from "@/components/orders/OrdersListView";
import type { Role } from "@/types";

const BUYER_ROLES: Role[] = ["user", "seller"];

const SECONDARY_ACTION =
  "inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 text-sm font-semibold text-foreground transition-colors hover:bg-card-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25";

export default function MyOrdersPage() {
  return (
    <RequireAuth roles={BUYER_ROLES}>
      <DashboardHeader
        badge={
          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-primary">
            <Package className="h-3.5 w-3.5" aria-hidden="true" />
            Purchases
          </span>
        }
        title="My Orders"
        description="Track your purchases from verified payment through delivery confirmation, escrow release, and reviews. Confirm receipt once your item arrives."
        actions={
          <>
            <Link href="/dashboard/user/reviews" className={SECONDARY_ACTION}>
              <MessageSquareQuote className="h-4 w-4" aria-hidden="true" />
              My reviews
            </Link>
            <Link href="/browse" className={SECONDARY_ACTION}>
              <Compass className="h-4 w-4" aria-hidden="true" />
              Browse listings
            </Link>
          </>
        }
      />
      <OrdersListView
        kind="purchases"
        detailBasePath="/dashboard/user/orders"
      />
    </RequireAuth>
  );
}
