"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  BadgeCheck,
  Heart,
  LayoutDashboard,
  MessageSquareQuote,
  Package,
  ShoppingBag,
  Star,
  Store,
  UserRound,
  Wallet,
} from "lucide-react";
import { RequireAuth, useAuthProfile } from "@/components/auth/RequireAuth";
import { DashboardErrorPanel } from "@/components/dashboard/DashboardErrorPanel";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { DashboardRecentOrders } from "@/components/dashboard/DashboardRecentOrders";
import { KpiCard } from "@/components/dashboard/KpiCard";
import { LoadingPanel } from "@/components/ui/loading-panel";
import { useWishlist } from "@/components/wishlist/WishlistProvider";
import { ApiClientError } from "@/lib/api";
import { cn, formatBdt, formatDate } from "@/lib/utils";
import { fetchBuyerAnalytics } from "@/services/analytics";
import type { BuyerAnalytics, Role } from "@/types";

const BUYER_ROLES: Role[] = ["user", "seller"];

export default function UserDashboardPage() {
  return (
    <RequireAuth roles={BUYER_ROLES}>
      <UserOverview />
    </RequireAuth>
  );
}

function RatingStars({ rating }: { rating: number }) {
  return (
    <span
      className="inline-flex shrink-0 items-center gap-0.5"
      aria-label={`${rating} out of 5 stars`}
    >
      {[1, 2, 3, 4, 5].map((value) => (
        <Star
          key={value}
          className={cn(
            "h-3.5 w-3.5",
            value <= rating
              ? "fill-amber-400 text-amber-400"
              : "text-stone-300"
          )}
          aria-hidden="true"
        />
      ))}
    </span>
  );
}

function UserOverview() {
  const { profile } = useAuthProfile();
  const { count } = useWishlist();
  const [analytics, setAnalytics] = useState<BuyerAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiClientError | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const requestIdRef = useRef(0);

  useEffect(() => {
    const requestId = ++requestIdRef.current;
    let cancelled = false;

    async function load(): Promise<void> {
      try {
        const data = await fetchBuyerAnalytics();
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
                "Could not load your dashboard analytics right now."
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
  }, [reloadToken]);

  const wishlistCount =
    analytics?.wishlistCount ?? count ?? profile.wishlistCount;

  function retry(): void {
    setLoading(true);
    setError(null);
    setReloadToken((token) => token + 1);
  }

  return (
    <>
      <DashboardHeader
        badge={
          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-primary">
            <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
            Buyer dashboard
          </span>
        }
        title={`Welcome back, ${profile.name.split(" ")[0]}!`}
        description="Manage your profile, wishlist, and orders from one place."
      />

      {loading && !analytics ? (
        <LoadingPanel
          label="Loading your dashboard analytics…"
          withSkeleton
          className="mb-8"
        />
      ) : error && !analytics ? (
        <DashboardErrorPanel
          message={error.message}
          onRetry={retry}
          compact={false}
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
            aria-label="Buyer overview"
            className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
          >
            <KpiCard
              label="Total orders"
              value={
                analytics
                  ? `${analytics.totalOrders} ${
                      analytics.totalOrders === 1 ? "order" : "orders"
                    }`
                  : "—"
              }
              hint="Every order you have placed on Bechedaw."
              icon={Package}
              tone="primary"
              href="/dashboard/user/orders"
              linkLabel="Open my orders"
              loading={loading && !analytics}
            />
            <KpiCard
              label="Total spent"
              value={analytics ? formatBdt(analytics.totalSpent) : "—"}
              hint="Paid orders, excluding cancelled and refunded."
              icon={Wallet}
              tone="success"
              loading={loading && !analytics}
            />
            <KpiCard
              label="Wishlist"
              value={`${wishlistCount} saved ${
                wishlistCount === 1 ? "item" : "items"
              }`}
              hint="Items you have saved for later."
              icon={Heart}
              tone="danger"
              href="/dashboard/user/wishlist"
              linkLabel="Open your wishlist"
              loading={loading && !analytics}
            />
            <KpiCard
              label="Account type"
              value={<span className="capitalize">{profile.role}</span>}
              hint={`Member since ${formatDate(profile.createdAt)}`}
              icon={BadgeCheck}
              tone="info"
              loading={loading && !analytics}
            />
          </section>

          <section className="mt-8 grid gap-6 xl:grid-cols-2">
            <div className="min-w-0 rounded-3xl border border-border bg-card p-5 shadow-sm">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-foreground">
                    Recent orders
                  </h2>
                  <p className="mt-0.5 text-xs text-muted">
                    Your latest purchases and their status.
                  </p>
                </div>
                <Link
                  href="/dashboard/user/orders"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                >
                  View all orders
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
              {loading && !analytics ? (
                <div
                  role="status"
                  aria-live="polite"
                  className="space-y-3"
                >
                  <span className="sr-only">Loading recent orders…</span>
                  <div className="h-14 animate-pulse rounded-2xl bg-card-muted" />
                  <div className="h-14 animate-pulse rounded-2xl bg-card-muted" />
                  <div className="h-14 animate-pulse rounded-2xl bg-card-muted" />
                </div>
              ) : (
                <DashboardRecentOrders
                  orders={analytics?.recentOrders ?? []}
                  perspective="buyer"
                  detailBasePath="/dashboard/user/orders"
                  emptyTitle="No orders yet"
                  emptyMessage="When you buy an item, paid orders and delivery progress will appear here."
                  emptyAction={{ href: "/browse", label: "Browse listings" }}
                />
              )}
            </div>

            <div className="min-w-0 rounded-3xl border border-border bg-card p-5 shadow-sm">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-foreground">
                    Recent reviews
                  </h2>
                  <p className="mt-0.5 text-xs text-muted">
                    Feedback you shared after completed orders.
                  </p>
                </div>
                <Link
                  href="/dashboard/user/reviews"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                >
                  View all reviews
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
              {loading && !analytics ? (
                <div
                  role="status"
                  aria-live="polite"
                  className="space-y-3"
                >
                  <span className="sr-only">Loading recent reviews…</span>
                  <div className="h-16 animate-pulse rounded-2xl bg-card-muted" />
                  <div className="h-16 animate-pulse rounded-2xl bg-card-muted" />
                </div>
              ) : analytics && analytics.recentReviews.length > 0 ? (
                <ul className="divide-y divide-border">
                  {analytics.recentReviews.map((review) => (
                    <li key={review.id} className="py-3 first:pt-0 last:pb-0">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <Link
                            href={`/dashboard/user/orders/${encodeURIComponent(review.orderId)}`}
                            className="block truncate text-sm font-semibold text-foreground hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                          >
                            {review.listing?.title ?? "Completed order"}
                          </Link>
                          <p className="mt-0.5 text-[11px] text-muted">
                            {review.orderNumber
                              ? `Order ${review.orderNumber} · `
                              : ""}
                            {formatDate(review.createdAt)}
                          </p>
                        </div>
                        <RatingStars rating={review.rating} />
                      </div>
                      <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-muted">
                        {review.comment}
                      </p>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border bg-card-muted/40 px-4 py-8 text-center">
                  <MessageSquareQuote
                    className="h-6 w-6 text-muted"
                    aria-hidden="true"
                  />
                  <p className="text-sm font-semibold text-foreground">
                    No reviews yet
                  </p>
                  <p className="max-w-sm text-xs leading-relaxed text-muted">
                    After an order is completed, you can leave a verified review
                    from the order details.
                  </p>
                  <Link
                    href="/dashboard/user/orders"
                    className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                  >
                    Go to my orders
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              )}
            </div>
          </section>
        </>
      )}

      <section className="mt-8">
        <h2 className="text-lg font-bold text-foreground">Quick actions</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Link
            href="/dashboard/user/profile"
            className="group flex items-start gap-4 rounded-3xl border border-border bg-card p-5 shadow-sm transition-colors hover:border-primary/40 hover:bg-primary/[0.03] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <UserRound className="h-5 w-5" aria-hidden="true" />
            </span>
            <span>
              <span className="block text-sm font-semibold text-foreground">
                Profile settings
              </span>
              <span className="mt-1 block text-sm leading-relaxed text-muted">
                Update your name, phone number, address, and profile image.
              </span>
            </span>
          </Link>
          <Link
            href={profile.role === "seller" ? "/dashboard/seller" : "/browse"}
            className="group flex items-start gap-4 rounded-3xl border border-border bg-card p-5 shadow-sm transition-colors hover:border-primary/40 hover:bg-primary/[0.03] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <LayoutDashboard className="h-5 w-5" aria-hidden="true" />
            </span>
            <span>
              <span className="block text-sm font-semibold text-foreground">
                {profile.role === "seller"
                  ? "Seller dashboard"
                  : "Browse listings"}
              </span>
              <span className="mt-1 block text-sm leading-relaxed text-muted">
                {profile.role === "seller"
                  ? "Manage your seller profile and listings."
                  : "Discover pre-owned goods from the community."}
              </span>
            </span>
          </Link>
          <Link
            href="/dashboard/user/orders"
            className="group flex items-start gap-4 rounded-3xl border border-border bg-card p-5 shadow-sm transition-colors hover:border-primary/40 hover:bg-primary/[0.03] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <Package className="h-5 w-5" aria-hidden="true" />
            </span>
            <span>
              <span className="block text-sm font-semibold text-foreground">
                My orders
              </span>
              <span className="mt-1 block text-sm leading-relaxed text-muted">
                Mark items as received, request a refund if something goes
                wrong, and review completed orders.
              </span>
            </span>
          </Link>
          <Link
            href="/dashboard/user/reviews"
            className="group flex items-start gap-4 rounded-3xl border border-border bg-card p-5 shadow-sm transition-colors hover:border-primary/40 hover:bg-primary/[0.03] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-50 text-amber-700">
              <MessageSquareQuote className="h-5 w-5" aria-hidden="true" />
            </span>
            <span>
              <span className="block text-sm font-semibold text-foreground">
                My reviews
              </span>
              <span className="mt-1 block text-sm leading-relaxed text-muted">
                See the reviews you have shared after completing orders.
              </span>
            </span>
          </Link>
          <Link
            href="/dashboard/user/wishlist"
            className="group flex items-start gap-4 rounded-3xl border border-border bg-card p-5 shadow-sm transition-colors hover:border-primary/40 hover:bg-primary/[0.03] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
              <Heart className="h-5 w-5" aria-hidden="true" />
            </span>
            <span>
              <span className="block text-sm font-semibold text-foreground">
                My wishlist
              </span>
              <span className="mt-1 block text-sm leading-relaxed text-muted">
                Review saved items, compare BDT prices, and remove items you no
                longer need.
              </span>
            </span>
          </Link>
          {profile.role === "user" ? (
            <Link
              href="/dashboard/user/become-seller"
              className="group flex items-start gap-4 rounded-3xl border border-border bg-card p-5 shadow-sm transition-colors hover:border-primary/40 hover:bg-primary/[0.03] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <Store className="h-5 w-5" aria-hidden="true" />
              </span>
              <span>
                <span className="block text-sm font-semibold text-foreground">
                  Become a seller
                </span>
                <span className="mt-1 block text-sm leading-relaxed text-muted">
                  Apply to sell pre-owned items. An admin will review your
                  business details and NID document.
                </span>
              </span>
            </Link>
          ) : null}
        </div>
      </section>
    </>
  );
}
