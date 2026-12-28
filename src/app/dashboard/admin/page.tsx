"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ArrowRight,
  ClipboardList,
  Clock,
  CreditCard,
  LayoutDashboard,
  MessageSquareQuote,
  Percent,
  ShieldCheck,
  Store,
  Tag,
  TrendingUp,
  Users,
} from "lucide-react";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { ApprovalTrendsChart } from "@/components/charts/ApprovalTrendsChart";
import { ChartCard } from "@/components/charts/ChartCard";
import { CHART_COLORS } from "@/components/charts/chart-utils";
import { ListingStatusChart } from "@/components/charts/ListingStatusChart";
import { MonthlyCountChart } from "@/components/charts/MonthlyCountChart";
import { MonthlyRevenueChart } from "@/components/charts/MonthlyRevenueChart";
import { PopularCategoriesChart } from "@/components/charts/PopularCategoriesChart";
import { AnalyticsRangeToggle } from "@/components/dashboard/AnalyticsRangeToggle";
import { DashboardErrorPanel } from "@/components/dashboard/DashboardErrorPanel";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { KpiCard } from "@/components/dashboard/KpiCard";
import { LoadingPanel } from "@/components/ui/loading-panel";
import { ApiClientError } from "@/lib/api";
import { formatBdt } from "@/lib/utils";
import { fetchAdminAnalyticsOverview } from "@/services/analytics";
import type { AdminAnalyticsOverview, AnalyticsMonths, Role } from "@/types";

const ADMIN_ROLES: Role[] = ["admin"];

export default function AdminDashboardPage() {
  return (
    <RequireAuth roles={ADMIN_ROLES}>
      <AdminDashboard />
    </RequireAuth>
  );
}

function AdminDashboard() {
  const [months, setMonths] = useState<AnalyticsMonths>(6);
  const [analytics, setAnalytics] = useState<AdminAnalyticsOverview | null>(
    null
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiClientError | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const requestIdRef = useRef(0);

  useEffect(() => {
    const requestId = ++requestIdRef.current;
    let cancelled = false;

    async function load(): Promise<void> {
      try {
        const data = await fetchAdminAnalyticsOverview(months);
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
                "Could not load platform analytics right now."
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

  const listingStatusDist = analytics?.listingStatusDist ?? {
    active: 0,
    pending: 0,
    sold: 0,
  };
  const totalListings =
    listingStatusDist.active +
    listingStatusDist.pending +
    listingStatusDist.sold;
  const monthlyRevenue = analytics?.monthlyRevenue ?? [];
  const monthlyOrders = analytics?.monthlyOrders ?? [];
  const monthlyListings = analytics?.monthlyListings ?? [];
  const approvalTrends = analytics?.approvalTrends ?? [];
  const popularCategories = analytics?.popularCategories ?? [];

  return (
    <>
      <DashboardHeader
        badge={
          <span className="inline-flex items-center gap-1.5 rounded-full bg-stone-900 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-white">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Administrator
          </span>
        }
        title="Admin dashboard"
        description="Platform oversight for users, sellers, listings, orders, transactions, and reviews."
        actions={
          <Link
            href="/dashboard/admin/profile"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 text-sm font-semibold text-foreground transition-colors hover:bg-card-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
          >
            Profile settings
          </Link>
        }
      />

      {loading && !analytics ? (
        <LoadingPanel
          label="Loading platform analytics…"
          withSkeleton
          className="mb-8"
        />
      ) : error && !analytics ? (
        <DashboardErrorPanel
          message={error.message}
          onRetry={retry}
          className="mb-8"
        />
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
            aria-label="Platform overview"
            className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
          >
            <KpiCard
              label="Total users"
              value={analytics ? analytics.totalUsers : "—"}
              hint="All registered buyer, seller, and admin accounts."
              icon={Users}
              tone="primary"
              loading={loading && !analytics}
            />
            <KpiCard
              label="Total sellers"
              value={analytics ? analytics.totalSellers : "—"}
              hint={
                analytics
                  ? `${analytics.pendingSellerApps} pending ${
                      analytics.pendingSellerApps === 1
                        ? "application"
                        : "applications"
                    } included`
                  : "Approved sellers plus pending applications."
              }
              icon={Store}
              tone="info"
              href="/dashboard/admin/sellers"
              linkLabel="Review sellers"
              loading={loading && !analytics}
            />
            <KpiCard
              label="Total orders"
              value={analytics ? analytics.totalOrders : "—"}
              hint="All orders ever placed, including cancelled and refunded."
              icon={ClipboardList}
              tone="info"
              loading={loading && !analytics}
            />
            <KpiCard
              label="GMV"
              value={analytics ? formatBdt(analytics.gmv) : "—"}
              hint="Paid order value, excluding cancelled and refunded orders (BR-014)."
              icon={TrendingUp}
              tone="success"
              loading={loading && !analytics}
            />
            <KpiCard
              label="Commission revenue"
              value={
                analytics ? formatBdt(analytics.commissionRevenue) : "—"
              }
              hint="Platform commission on eligible orders, shown separately from GMV."
              icon={Percent}
              tone="warning"
              loading={loading && !analytics}
            />
            <KpiCard
              label="Pending seller apps"
              value={analytics ? analytics.pendingSellerApps : "—"}
              hint="Seller applications waiting for admin review."
              icon={Clock}
              tone="danger"
              href="/dashboard/admin/sellers"
              linkLabel="Review applications"
              loading={loading && !analytics}
            />
          </section>

          <section aria-label="Platform analytics" className="mb-8">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-foreground">
                  Platform analytics
                </h2>
                <p className="mt-1 text-xs text-muted">
                  Trends for the last {months} months (UTC).
                </p>
              </div>
              <AnalyticsRangeToggle
                value={months}
                onChange={handleMonthsChange}
                disabled={loading}
              />
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
              <ChartCard
                title="Monthly GMV"
                description="Paid order value excluding cancelled and refunded orders (BDT)."
                loading={loading}
                isEmpty={
                  !loading && !monthlyRevenue.some((point) => point.revenue > 0)
                }
                emptyMessage="No paid orders in this period yet."
              >
                <MonthlyRevenueChart
                  data={monthlyRevenue}
                  seriesName="GMV"
                  ariaLabel={`Monthly gross merchandise value for the last ${months} months`}
                />
              </ChartCard>

              <ChartCard
                title="Monthly orders"
                description="All orders placed each month."
                loading={loading}
                isEmpty={
                  !loading && !monthlyOrders.some((point) => point.count > 0)
                }
                emptyMessage="No orders were placed in this period."
              >
                <MonthlyCountChart
                  data={monthlyOrders}
                  seriesName="Orders"
                  color={CHART_COLORS.primary}
                  ariaLabel={`Monthly order count for the last ${months} months`}
                />
              </ChartCard>

              <ChartCard
                title="Monthly new listings"
                description="Listings created each month (removed listings excluded)."
                loading={loading}
                isEmpty={
                  !loading && !monthlyListings.some((point) => point.count > 0)
                }
                emptyMessage="No listings were created in this period."
              >
                <MonthlyCountChart
                  data={monthlyListings}
                  seriesName="Listings"
                  color={CHART_COLORS.accent}
                  ariaLabel={`Monthly new listings for the last ${months} months`}
                />
              </ChartCard>

              <ChartCard
                title="Seller application decisions"
                description="Approved and rejected seller applications per month."
                loading={loading}
                isEmpty={
                  !loading &&
                  !approvalTrends.some(
                    (point) => point.approved + point.rejected > 0
                  )
                }
                emptyMessage="No seller application decisions in this period."
              >
                <ApprovalTrendsChart data={approvalTrends} />
              </ChartCard>

              <ChartCard
                title="Listing status distribution"
                description="Active, pending, and sold listings across the platform."
                loading={loading}
                isEmpty={!loading && totalListings === 0}
                emptyMessage="No listings have been created yet."
              >
                <ListingStatusChart
                  counts={listingStatusDist}
                  ariaLabel="Platform listing status distribution"
                />
              </ChartCard>

              <ChartCard
                title="Popular categories"
                description="Categories with the most listings."
                loading={loading}
                isEmpty={!loading && popularCategories.length === 0}
                emptyMessage="No categorised listings yet."
              >
                <PopularCategoriesChart data={popularCategories} />
              </ChartCard>
            </div>
          </section>
        </>
      )}

      <section aria-label="Management">
        <h2 className="mb-4 text-lg font-bold text-foreground">Management</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <AdminActionCard
            href="/dashboard/admin/users"
            icon={<Users className="h-5 w-5" aria-hidden="true" />}
            title="User governance"
            description="Search buyer accounts, inspect recent orders, ban or unban users with an audit trail, and promote eligible buyers to sellers."
            actionLabel="Manage users"
          />
          <AdminActionCard
            href="/dashboard/admin/sellers"
            icon={<Store className="h-5 w-5" aria-hidden="true" />}
            title="Sellers"
            description="Review seller applications and private NID documents, manage suspended accounts, and inspect each seller's listings and sales."
            actionLabel="Manage sellers"
          />
          <AdminActionCard
            href="/dashboard/admin/orders"
            icon={<ClipboardList className="h-5 w-5" aria-hidden="true" />}
            title="Orders"
            description="Search and filter platform orders, resolve buyer refund requests through the payment gateway, and manually override stalled deliveries."
            actionLabel="Oversee orders"
          />
          <AdminActionCard
            href="/dashboard/admin/transactions"
            icon={<CreditCard className="h-5 w-5" aria-hidden="true" />}
            title="Transactions"
            description="Browse the platform-wide payment ledger with transaction status, buyer, seller, order, and date-range filters."
            actionLabel="View ledger"
          />
          <AdminActionCard
            href="/dashboard/admin/reviews"
            icon={
              <MessageSquareQuote className="h-5 w-5" aria-hidden="true" />
            }
            title="Review moderation"
            description="Inspect seller reviews by rating or seller account and delete abusive or fraudulent reviews to keep trust scores accurate."
            actionLabel="Moderate reviews"
          />
          <AdminActionCard
            href="/dashboard/admin/listings"
            icon={<LayoutDashboard className="h-5 w-5" aria-hidden="true" />}
            title="Listing moderation"
            description="Review submitted listings, approve or reject with reasons, feature approved items, and remove content that breaks the rules."
            actionLabel="Moderate listings"
          />
          <AdminActionCard
            href="/dashboard/admin/categories"
            icon={<Tag className="h-5 w-5" aria-hidden="true" />}
            title="Categories"
            description="Create, edit, activate, or delete marketplace categories. Categories with listings are protected."
            actionLabel="Manage categories"
          />
        </div>
      </section>
    </>
  );
}

function AdminActionCard({
  href,
  icon,
  title,
  description,
  actionLabel,
}: {
  href: string;
  icon: ReactNode;
  title: string;
  description: string;
  actionLabel: string;
}) {
  return (
    <Link
      href={href}
      className="group flex flex-col rounded-3xl border border-border bg-card p-6 shadow-sm transition-colors hover:border-primary/40 hover:bg-primary/[0.03] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20"
    >
      <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary/10 text-primary">
        {icon}
      </span>
      <h2 className="mt-4 text-base font-bold text-foreground">{title}</h2>
      <p className="mt-1.5 flex-1 text-sm leading-relaxed text-muted">
        {description}
      </p>
      <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-primary underline-offset-4 group-hover:underline">
        {actionLabel}
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </span>
    </Link>
  );
}
