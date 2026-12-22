"use client";

import Link from "next/link";
import {
  BadgeCheck,
  Heart,
  LayoutDashboard,
  Package,
  ShoppingBag,
  Store,
  UserRound,
} from "lucide-react";
import { RequireAuth, useAuthProfile } from "@/components/auth/RequireAuth";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { formatDate } from "@/lib/utils";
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
        <div className="rounded-3xl border border-border bg-card p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">Wishlist</p>
          <p className="mt-2 flex items-center gap-2 text-xl font-bold text-foreground">
            <Heart className="h-5 w-5 text-primary" aria-hidden="true" />
            {profile.wishlistCount} saved {profile.wishlistCount === 1 ? "item" : "items"}
          </p>
          <p className="mt-1 text-xs text-muted">Wishlist browsing arrives in Milestone 4</p>
        </div>
        <div className="rounded-3xl border border-border bg-card p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">Orders</p>
          <p className="mt-2 flex items-center gap-2 text-xl font-bold text-foreground">
            <Package className="h-5 w-5 text-primary" aria-hidden="true" />
            0 orders
          </p>
          <p className="mt-1 text-xs text-muted">Checkout arrives in Milestone 5</p>
        </div>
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
