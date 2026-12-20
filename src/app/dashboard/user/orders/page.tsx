"use client";

import { Package } from "lucide-react";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { LoadingPanel } from "@/components/ui/loading-panel";
import type { Role } from "@/types";

const BUYER_ROLES: Role[] = ["user", "seller"];

export default function MyOrdersPage() {
  return (
    <RequireAuth roles={BUYER_ROLES}>
      <DashboardHeader
        title="My Orders"
        description="Track your purchases from payment verification through delivery confirmation."
      />
      <div className="rounded-3xl border border-dashed border-border bg-card p-6">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <Package className="h-6 w-6" aria-hidden="true" />
        </span>
        <h2 className="mt-4 text-lg font-bold text-foreground">No orders yet</h2>
        <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-muted">
          Checkout and order tracking are part of Milestone 5. Once payment is
          available, your verified orders will appear here with their live
          status, escrow state, and delivery confirmations.
        </p>
        <LoadingPanel
          label="Order history will be enabled with checkout."
          className="mt-5 border-none bg-card-muted/60 py-8"
        />
      </div>
    </RequireAuth>
  );
}
