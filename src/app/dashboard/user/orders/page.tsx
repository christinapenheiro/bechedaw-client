"use client";

import { Package } from "lucide-react";
import Link from "next/link";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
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
          You haven&apos;t placed any orders yet. When you complete a verified
          checkout, your order will appear here with its payment status, escrow
          state, and delivery confirmations.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link
            href="/browse"
            className="inline-flex h-11 items-center justify-center rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/30"
          >
            Browse listings
          </Link>
          <Link
            href="/"
            className="inline-flex h-11 items-center justify-center rounded-xl border border-border bg-card px-5 text-sm font-semibold text-foreground transition-colors hover:bg-card-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
          >
            Back to home
          </Link>
        </div>
      </div>
    </RequireAuth>
  );
}
