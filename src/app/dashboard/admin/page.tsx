"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import {
  ArrowRight,
  ClipboardList,
  CreditCard,
  LayoutDashboard,
  MessageSquareQuote,
  ShieldCheck,
  Store,
  Tag,
  Users,
} from "lucide-react";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import type { Role } from "@/types";

const ADMIN_ROLES: Role[] = ["admin"];

export default function AdminDashboardPage() {
  return (
    <RequireAuth roles={ADMIN_ROLES}>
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
          icon={<MessageSquareQuote className="h-5 w-5" aria-hidden="true" />}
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
    </RequireAuth>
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
