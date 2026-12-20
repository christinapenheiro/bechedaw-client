"use client";

import Link from "next/link";
import {
  BadgeCheck,
  Clock,
  Package,
  PlusCircle,
  Store,
  UserRound,
} from "lucide-react";
import { RequireAuth, useAuthProfile } from "@/components/auth/RequireAuth";
import {
  ComingSoonCard,
  DashboardHeader,
} from "@/components/dashboard/DashboardHeader";
import type { Role } from "@/types";

const SELLER_ROLES: Role[] = ["seller"];

export default function SellerDashboardPage() {
  return (
    <RequireAuth roles={SELLER_ROLES} requireApprovedSeller>
      <SellerOverview />
    </RequireAuth>
  );
}

function SellerOverview() {
  const { profile } = useAuthProfile();

  return (
    <>
      <DashboardHeader
        badge={
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-emerald-700 ring-1 ring-emerald-200">
            <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Approved seller
          </span>
        }
        title={`Seller dashboard — ${profile.businessName ?? profile.name}`}
        description="Your seller workspace. Listings and sales tools will unlock in the next milestones."
        actions={
          <Link
            href="/dashboard/seller/profile"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 text-sm font-semibold text-foreground transition-colors hover:bg-card-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
          >
            <UserRound className="h-4 w-4" aria-hidden="true" />
            Edit seller profile
          </Link>
        }
      />

      <section className="mb-8 grid gap-4 sm:grid-cols-3">
        <div className="rounded-3xl border border-border bg-card p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">Status</p>
          <p className="mt-2 flex items-center gap-2 text-xl font-bold capitalize text-foreground">
            <Store className="h-5 w-5 text-primary" aria-hidden="true" />
            {profile.sellerStatus}
          </p>
          <p className="mt-1 text-xs text-muted">Your seller account is active.</p>
        </div>
        <div className="rounded-3xl border border-border bg-card p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">Listings</p>
          <p className="mt-2 flex items-center gap-2 text-xl font-bold text-foreground">
            <Package className="h-5 w-5 text-primary" aria-hidden="true" />
            0 listings
          </p>
          <p className="mt-1 text-xs text-muted">Listing creation arrives in Milestone 3</p>
        </div>
        <div className="rounded-3xl border border-border bg-card p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">Sales</p>
          <p className="mt-2 flex items-center gap-2 text-xl font-bold text-foreground">
            <Clock className="h-5 w-5 text-primary" aria-hidden="true" />
            0 orders
          </p>
          <p className="mt-1 text-xs text-muted">Order management arrives in Milestone 6</p>
        </div>
      </section>

      <section>
        <h2 className="text-lg font-bold text-foreground">Coming to your seller workspace</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <ComingSoonCard
            icon={<PlusCircle className="h-5 w-5" aria-hidden="true" />}
            title="Create and manage listings"
            description="Publish items with photos, pricing in BDT, and category details. New listings are reviewed by an admin before going live."
            milestone="Milestone 3"
          />
          <ComingSoonCard
            icon={<Package className="h-5 w-5" aria-hidden="true" />}
            title="Sales and delivery"
            description="See incoming orders, mark items as shipped, and confirm deliveries to complete orders and release escrow."
            milestone="Milestone 6"
          />
        </div>
      </section>
    </>
  );
}
