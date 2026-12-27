"use client";

import Link from "next/link";
import { ArrowLeft, MessageSquareQuote, Package } from "lucide-react";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { OrdersListView } from "@/components/orders/OrdersListView";
import type { Role } from "@/types";

const SELLER_ROLES: Role[] = ["seller"];

const SECONDARY_ACTION =
  "inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 text-sm font-semibold text-foreground transition-colors hover:bg-card-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25";

export default function SellerPurchasesPage() {
  return (
    <RequireAuth roles={SELLER_ROLES} requireApprovedSeller>
      <DashboardHeader
        badge={
          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-primary">
            <Package className="h-3.5 w-3.5" aria-hidden="true" />
            Purchases
          </span>
        }
        title="My Purchases"
        description="Items you bought from other sellers. Confirm receipt when they arrive, request a refund if something goes wrong, and review completed orders."
        actions={
          <>
            <Link href="/dashboard/seller" className={SECONDARY_ACTION}>
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Seller dashboard
            </Link>
            <Link href="/dashboard/user/reviews" className={SECONDARY_ACTION}>
              <MessageSquareQuote className="h-4 w-4" aria-hidden="true" />
              My reviews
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
