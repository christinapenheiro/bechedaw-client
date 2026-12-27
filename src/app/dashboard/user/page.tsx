"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  BadgeCheck,
  Heart,
  LayoutDashboard,
  MessageSquareQuote,
  Package,
  ShoppingBag,
  Store,
  UserRound,
} from "lucide-react";
import { RequireAuth, useAuthProfile } from "@/components/auth/RequireAuth";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { useWishlist } from "@/components/wishlist/WishlistProvider";
import { formatDate } from "@/lib/utils";
import { fetchMyPurchases } from "@/services/orders";
import type { Role } from "@/types";

const BUYER_ROLES: Role[] = ["user", "seller"];

export default function UserDashboardPage() {
  return (
    <RequireAuth roles={BUYER_ROLES}>
      <UserOverview />
    </RequireAuth>
  );
}

function UserOverview() {
  const { profile } = useAuthProfile();
  const { count } = useWishlist();
  const wishlistCount = count ?? profile.wishlistCount;
  const [ordersTotal, setOrdersTotal] = useState<number | null>(null);
  const [ordersError, setOrdersError] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function load(): Promise<void> {
      try {
        const purchases = await fetchMyPurchases({ page: 1, limit: 1 });
        if (cancelled) return;
        setOrdersTotal(purchases.meta.total);
        setOrdersError(false);
      } catch {
        if (cancelled) return;
        setOrdersError(true);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  const ordersLabel = ordersError
    ? "—"
    : ordersTotal === null
      ? "…"
      : `${ordersTotal} ${ordersTotal === 1 ? "order" : "orders"}`;

  const ordersHint = ordersError
    ? "Could not load your order count right now."
    : ordersTotal === null
      ? "Loading your order summary…"
      : ordersTotal === 0
        ? "Completed checkouts will appear here."
        : "Track deliveries, confirmations, and refunds.";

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

      <section className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-3xl border border-border bg-card p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">Account type</p>
          <p className="mt-2 flex items-center gap-2 text-xl font-bold capitalize text-foreground">
            <BadgeCheck className="h-5 w-5 text-primary" aria-hidden="true" />
            {profile.role}
          </p>
          <p className="mt-1 text-xs text-muted">Member since {formatDate(profile.createdAt)}</p>
        </div>
        <Link
          href="/dashboard/user/wishlist"
          className="group rounded-3xl border border-border bg-card p-5 shadow-sm transition-colors hover:border-primary/40 hover:bg-primary/[0.03] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20"
        >
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">Wishlist</p>
          <p className="mt-2 flex items-center gap-2 text-xl font-bold text-foreground">
            <Heart className="h-5 w-5 text-primary" aria-hidden="true" />
            {wishlistCount} saved {wishlistCount === 1 ? "item" : "items"}
          </p>
          <p className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-primary">
            Open your wishlist
            <ArrowRight
              className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </p>
        </Link>
        <Link
          href="/dashboard/user/orders"
          className="group rounded-3xl border border-border bg-card p-5 shadow-sm transition-colors hover:border-primary/40 hover:bg-primary/[0.03] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20"
        >
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">Orders</p>
          <p className="mt-2 flex items-center gap-2 text-xl font-bold text-foreground">
            <Package className="h-5 w-5 text-primary" aria-hidden="true" />
            {ordersLabel}
          </p>
          <p className="mt-1 text-xs text-muted">{ordersHint}</p>
          <p className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-primary">
            Open my orders
            <ArrowRight
              className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </p>
        </Link>
      </section>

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
              <span className="block text-sm font-semibold text-foreground">Profile settings</span>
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
                {profile.role === "seller" ? "Seller dashboard" : "Browse listings"}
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
