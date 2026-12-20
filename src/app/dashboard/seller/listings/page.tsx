"use client";

import { Link2, Package } from "lucide-react";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import type { Role } from "@/types";

const SELLER_ROLES: Role[] = ["seller"];

export default function SellerListingsPage() {
  return (
    <RequireAuth roles={SELLER_ROLES} requireApprovedSeller>
      <DashboardHeader
        title="My Listings"
        description="Manage the items you have listed for sale on Bechedaw.com."
      />
      <div className="rounded-3xl border border-dashed border-border bg-card p-6">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <Package className="h-6 w-6" aria-hidden="true" />
        </span>
        <h2 className="mt-4 text-lg font-bold text-foreground">Listing management is coming soon</h2>
        <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-muted">
          Listing creation, editing, and moderation status will be available in
          Milestone 3. New listings start as pending and become publicly visible
          once an administrator approves them.
        </p>
        <p className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-card-muted px-3 py-1 text-xs font-medium text-muted">
          <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
          Approved sellers only
        </p>
      </div>
    </RequireAuth>
  );
}
