"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  BadgeCheck,
  Package,
  PlusCircle,
  ShieldCheck,
  ShoppingBag,
  Store,
  Truck,
  UserRound,
  Wallet,
} from "lucide-react";
import { RequireAuth, useAuthProfile } from "@/components/auth/RequireAuth";
import { AnalyticsRangeToggle } from "@/components/dashboard/AnalyticsRangeToggle";
import { DashboardErrorPanel } from "@/components/dashboard/DashboardErrorPanel";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { DashboardRecentOrders } from "@/components/dashboard/DashboardRecentOrders";
import { KpiCard } from "@/components/dashboard/KpiCard";
import { ChartCard } from "@/components/charts/ChartCard";
import { MonthlyRevenueChart } from "@/components/charts/MonthlyRevenueChart";
import { LoadingPanel } from "@/components/ui/loading-panel";
import { ApiClientError } from "@/lib/api";
import { formatBdt } from "@/lib/utils";
import { fetchSellerAnalytics } from "@/services/analytics";
import type { AnalyticsMonths, Role, SellerAnalytics } from "@/types";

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
  const [months, setMonths] = useState<AnalyticsMonths>(6);
  const [analytics, setAnalytics] = useState<SellerAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiClientError | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const requestIdRef = useRef(0);

  useEffect(() => {
    const requestId = ++requestIdRef.current;
    let cancelled = false;

    async function load(): Promise<void> {
      try {
        const data = await fetchSellerAnalytics(months);
        if (cancelled || requestId !== requestIdRef.current) return;
        setAnalytics(data);
        setError(null);
      } catch (err) {
        if (cancelled || requestId !== requestIdRef.current) return;
        setError(
          err instanceof ApiClientError
            ? err
            : new ApiClientError(
                500,
                "UNKNOWN",
                "Could not load your seller analytics right now."
              )
        );
      } finally {
        if (!cancelled && requestId === requestIdRef.current) {
          setLoading(false);
        }
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [months, reloadToken]);

  function retry(): void {
    setLoading(true);
    setError(null);
    setReloadToken((token) => token + 1);
  }

  function handleMonthsChange(next: AnalyticsMonths): void {
    if (next === months) return;
    setLoading(true);
    setError(null);
    setMonths(next);
  }

  const listingCounts = analytics?.listingCounts;
  const totalListings = listingCounts
    ? listingCounts.active + listingCounts.pending + listingCounts.sold
    : null;
  const monthlyRevenue = analytics?.monthlyRevenue ?? [];
  const hasMonthlyRevenue = monthlyRevenue.some((point) => point.revenue > 0);

  return (
    <>
      <DashboardHeader
        badge={
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-emerald-700 ring-1 ring-emerald-200">
            <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Approved seller
          </span>
        }
        title={`Seller dashboard · ${profile.businessName ?? profile.name}`}
        description="Create and manage your listings, track sales and payouts, and keep up with moderation decisions from one place."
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

      {loading && !analytics ? (
        <LoadingPanel
          label="Loading your seller analytics…"
          withSkeleton
          className="mb-8"
        />
      ) : error && !analytics ? (
        <DashboardErrorPanel message={error.message} onRetry={retry} />
      ) : (
        <>
          {error ? (
            <div className="mb-6">
              <DashboardErrorPanel
                message={error.message}
                onRetry={retry}
                compact
              />
            </div>
          ) : null}

          <section
            aria-label="Seller overview"
            className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
          >
            <KpiCard
              label="Status"
              value={<span className="capitalize">{profile.sellerStatus}</span>}
              hint="Your seller account is active."
              icon={Store}
              tone="success"
            />
            <KpiCard
              label="Total orders"
              value={analytics ? analytics.totalOrders : "—"}
              hint="Orders placed for your listings."
              icon={ShoppingBag}
              tone="primary"
              loading={loading && !analytics}
            />
            <KpiCard
              label="Pending shipments"
              value={analytics ? analytics.pendingShipments : "—"}
              hint="Confirmed orders waiting to be shipped."
              icon={Truck}
              tone="warning"
              href="/dashboard/seller/sales"
              linkLabel="Manage sales"
              loading={loading && !analytics}
            />
            <KpiCard
              label="Revenue in escrow"
              value={analytics ? formatBdt(analytics.revenueHeldEscrow) : "—"}
              hint="Paid payouts held until the order completes."
              icon={ShieldCheck}
              tone="warning"
              loading={loading && !analytics}
            />
            <KpiCard
              label="Revenue released"
              value={analytics ? formatBdt(analytics.revenueReleased) : "—"}
              hint="Payouts released after delivery confirmation."
              icon={Wallet}
              tone="success"
              loading={loading && !analytics}
            />
            <KpiCard
              label="Listings"
              value={
                totalListings === null
                  ? "—"
                  : `${totalListings} ${
                      totalListings === 1 ? "listing" : "listings"
                    }`
              }
              hint={
                listingCounts
                  ? `${listingCounts.active} active · ${listingCounts.pending} pending · ${listingCounts.sold} sold`
                  : "Active, pending, and sold listings."
              }
              icon={Package}
              tone="info"
              href="/dashboard/seller/listings"
              linkLabel="Manage listings"
              loading={loading && !analytics}
            />
          </section>

          <section aria-label="Sales analytics" className="mb-8">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-foreground">
                  Sales analytics
                </h2>
                <p className="mt-1 text-xs text-muted">
                  Monthly payout trend for the last {months} months (UTC).
                </p>
              </div>
              <AnalyticsRangeToggle
                value={months}
                onChange={handleMonthsChange}
                disabled={loading}
              />
            </div>
            <ChartCard
              title="Monthly revenue"
              description="Seller payout from paid orders, excluding cancelled and refunded orders (BDT)."
              loading={loading}
              isEmpty={!loading && !hasMonthlyRevenue}
              emptyMessage="No paid sales in this period yet. Completed orders will appear here."
            >
              <MonthlyRevenueChart
                data={monthlyRevenue}
                seriesName="Seller revenue"
                ariaLabel={`Monthly seller revenue for the last ${months} months`}
              />
            </ChartCard>
          </section>

          <section
            aria-label="Recent sales"
            className="mb-8 rounded-3xl border border-border bg-card p-5 shadow-sm"
          >
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-foreground">
                  Recent sales
                </h2>
                <p className="mt-0.5 text-xs text-muted">
                  Your latest orders and their delivery status.
                </p>
              </div>
              <Link
                href="/dashboard/seller/sales"
                className="inline-flex items-center gap-1 text-xs font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
              >
                View all sales
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
            <DashboardRecentOrders
              orders={analytics?.recentOrders ?? []}
              perspective="seller"
              detailBasePath="/dashboard/seller/sales"
              emptyTitle="No sales yet"
              emptyMessage="When a buyer pays for one of your listings, the order will appear here for shipping."
              emptyAction={{
                href: "/dashboard/seller/listings/create",
                label: "Create a listing",
              }}
            />
          </section>
        </>
      )}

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
            <h3 className="mt-4 text-base font-bold text-foreground">
              My listings
            </h3>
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
            <h3 className="mt-4 text-base font-bold text-foreground">
              Sales and delivery
            </h3>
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
            className="group flex flex-col rounded-3xl border border-border bg-card p-6 shadow-sm transition-colors hover:border-primary/40 hover:bg-primary/[0.03] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20 sm:col-span-2"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <ShoppingBag className="h-5 w-5" aria-hidden="true" />
            </span>
            <h3 className="mt-4 text-base font-bold text-foreground">
              My purchases
            </h3>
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
