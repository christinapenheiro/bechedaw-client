"use client";

import Link from "next/link";
import { ArrowLeft, Package, Truck } from "lucide-react";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { OrdersListView } from "@/components/orders/OrdersListView";
import type { Role } from "@/types";

const SELLER_ROLES: Role[] = ["seller"];

const SECONDARY_ACTION =
  "inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 text-sm font-semibold text-foreground transition-colors hover:bg-card-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25";

export default function SellerSalesPage() {
  return (
    <RequireAuth roles={SELLER_ROLES} requireApprovedSeller>
      <DashboardHeader
        badge={
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-emerald-700 ring-1 ring-emerald-200">
            <Truck className="h-3.5 w-3.5" aria-hidden="true" />
            Seller sales
          </span>
        }
        title="My Sales"
        description="Manage incoming orders: mark items as shipped and confirm delivery from your side. Once the buyer also confirms receipt, the order completes and escrow is released."
        actions={
          <>
            <Link href="/dashboard/seller" className={SECONDARY_ACTION}>
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Seller dashboard
            </Link>
            <Link
              href="/dashboard/seller/purchases"
              className={SECONDARY_ACTION}
            >
              <Package className="h-4 w-4" aria-hidden="true" />
              My purchases
            </Link>
          </>
        }
      />
      <OrdersListView
        kind="sales"
        detailBasePath="/dashboard/seller/sales"
      />
    </RequireAuth>
  );
}
