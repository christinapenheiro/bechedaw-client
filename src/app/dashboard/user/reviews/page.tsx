"use client";

import Link from "next/link";
import { ArrowLeft, Star } from "lucide-react";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { MyReviewsView } from "@/components/reviews/MyReviewsView";
import type { Role } from "@/types";

const BUYER_ROLES: Role[] = ["user", "seller"];

export default function MyReviewsPage() {
  return (
    <RequireAuth roles={BUYER_ROLES}>
      <DashboardHeader
        badge={
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-amber-800 ring-1 ring-amber-200">
            <Star className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
            Reviews &amp; trust
          </span>
        }
        title="My Reviews"
        description="Reviews you have shared after completing an order. Each completed order can be reviewed once, and reviews help other buyers trust sellers."
        actions={
          <Link
            href="/dashboard/user/orders"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 text-sm font-semibold text-foreground transition-colors hover:bg-card-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to my orders
          </Link>
        }
      />
      <MyReviewsView />
    </RequireAuth>
  );
}
