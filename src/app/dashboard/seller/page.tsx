"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  BadgeCheck,
  Package,
  PlusCircle,
  ShoppingBag,
  Store,
  Truck,
  UserRound,
} from "lucide-react";
import { RequireAuth, useAuthProfile } from "@/components/auth/RequireAuth";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { fetchSellerListings } from "@/services/listings";
import { fetchMySales } from "@/services/orders";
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
  const [listingTotal, setListingTotal] = useState<number | null>(null);
  const [pendingTotal, setPendingTotal] = useState<number | null>(null);
  const [listingError, setListingError] = useState(false);
  const [salesTotal, setSalesTotal] = useState<number | null>(null);
  const [salesError, setSalesError] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function loadListings(): Promise<void> {
      try {
        const [all, pending] = await Promise.all([
          fetchSellerListings({ page: 1, limit: 1 }),
          fetchSellerListings({
            approvalStatus: "pending",
            page: 1,
            limit: 1,
          }),
        ]);
        if (cancelled) return;
        setListingTotal(all.meta.total);
        setPendingTotal(pending.meta.total);
        setListingError(false);
      } catch {
        if (cancelled) return;
        setListingError(true);
      }
    }

    async function loadSales(): Promise<void> {
      try {
        const sales = await fetchMySales({ page: 1, limit: 1 });
        if (cancelled) return;
        setSalesTotal(sales.meta.total);
        setSalesError(false);
      } catch {
        if (cancelled) return;
        setSalesError(true);
      }
    }

    void loadListings();
    void loadSales();
    return () => {
      cancelled = true;
    };
  }, []);

  const listingsLabel = listingError
    ? "—"
    : listingTotal === null
      ? "…"
      : `${listingTotal} ${listingTotal === 1 ? "listing" : "listings"}`;

  const listingsHint = listingError
    ? "Could not load listing counts right now."
    : pendingTotal === null
      ? "Loading your listing summary…"
      : pendingTotal > 0
        ? `${pendingTotal} awaiting admin review`
        : "No listings are awaiting review.";

  const salesLabel = salesError
    ? "—"
    : salesTotal === null
      ? "…"
      : `${salesTotal} ${salesTotal === 1 ? "sale" : "sales"}`;

  const salesHint = salesError
    ? "Could not load your sales count right now."
    : salesTotal === null
      ? "Loading your sales summary…"
      : salesTotal === 0
        ? "Paid orders will appear here for shipping."
        : "Track shipping, confirmations, and escrow.";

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
        description="Create and manage your listings, and keep track of moderation decisions from one place."
        actions={
          <>
            <Link
              href="/dashboard/seller/profile"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 text-sm font-semibold text-foreground transition-colors hover:bg-card-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
            >
              <UserRound className="h-4 w-4" aria-hidden="true" />
              Edit seller profile
            </Link>
            <Link
              href="/dashboard/seller/listings/create"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/30"
            >
              <PlusCircle className="h-4 w-4" aria-hidden="true" />
              Create listing
            </Link>
          </>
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
            {listingsLabel}
          </p>
          <p className="mt-1 text-xs text-muted">{listingsHint}</p>
        </div>
        <Link
          href="/dashboard/seller/sales"
          className="group rounded-3xl border border-border bg-card p-5 shadow-sm transition-colors hover:border-primary/40 hover:bg-primary/[0.03] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20"
        >
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">Sales</p>
          <p className="mt-2 flex items-center gap-2 text-xl font-bold text-foreground">
            <Truck className="h-5 w-5 text-primary" aria-hidden="true" />
            {salesLabel}
          </p>
          <p className="mt-1 text-xs text-muted">{salesHint}</p>
          <p className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-primary">
            Manage sales
            <ArrowRight
              className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </p>
        </Link>
      </section>

      <section>
        <h2 className="text-lg font-bold text-foreground">Manage your shop</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Link
            href="/dashboard/seller/listings"
            className="group flex flex-col rounded-3xl border border-border bg-card p-6 shadow-sm transition-colors hover:border-primary/40 hover:bg-primary/[0.03] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <Package className="h-5 w-5" aria-hidden="true" />
            </span>
            <h3 className="mt-4 text-base font-bold text-foreground">My listings</h3>
            <p className="mt-1.5 flex-1 text-sm leading-relaxed text-muted">
              Create listings with photos and BDT pricing, track approval
              decisions and rejection reasons, pause or relist items, and remove
              listings you no longer sell.
            </p>
            <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-primary underline-offset-4 group-hover:underline">
              Manage listings
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </span>
          </Link>
          <Link
            href="/dashboard/seller/sales"
            className="group flex flex-col rounded-3xl border border-border bg-card p-6 shadow-sm transition-colors hover:border-primary/40 hover:bg-primary/[0.03] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <Truck className="h-5 w-5" aria-hidden="true" />
            </span>
            <h3 className="mt-4 text-base font-bold text-foreground">Sales and delivery</h3>
            <p className="mt-1.5 flex-1 text-sm leading-relaxed text-muted">
              See incoming orders, mark items as shipped with courier details,
              and confirm delivery from your side to complete orders and release
              escrow.
            </p>
            <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-primary underline-offset-4 group-hover:underline">
              Manage sales
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </span>
          </Link>
          <Link
            href="/dashboard/seller/purchases"
            className="group flex flex-col rounded-3xl border border-border bg-card p-6 shadow-sm transition-colors hover:border-primary/40 hover:bg-primary/[0.03] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <ShoppingBag className="h-5 w-5" aria-hidden="true" />
            </span>
            <h3 className="mt-4 text-base font-bold text-foreground">My purchases</h3>
            <p className="mt-1.5 flex-1 text-sm leading-relaxed text-muted">
              Track items you bought from other sellers, confirm receipt,
              request refunds, and leave reviews once orders complete.
            </p>
            <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-primary underline-offset-4 group-hover:underline">
              View purchases
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </span>
          </Link>
        </div>
      </section>
    </>
  );
}
