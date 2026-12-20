"use client";

import Link from "next/link";
import {
  ClipboardList,
  LayoutDashboard,
  ShieldCheck,
  Store,
  Users,
} from "lucide-react";
import { RequireAuth } from "@/components/auth/RequireAuth";
import {
  ComingSoonCard,
  DashboardHeader,
} from "@/components/dashboard/DashboardHeader";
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
        description="Platform oversight for users, sellers, listings, and orders."
        actions={
          <Link
            href="/dashboard/admin/profile"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 text-sm font-semibold text-foreground transition-colors hover:bg-card-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
          >
            Profile settings
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <ComingSoonCard
          icon={<Users className="h-5 w-5" aria-hidden="true" />}
          title="User governance"
          description="Search accounts, review activity, and ban or unban users with a full audit trail."
          milestone="Milestone 7"
        />
        <ComingSoonCard
          icon={<Store className="h-5 w-5" aria-hidden="true" />}
          title="Seller approvals"
          description="Review seller applications and private verification documents, then approve, reject, or promote accounts."
          milestone="Milestone 2"
        />
        <ComingSoonCard
          icon={<LayoutDashboard className="h-5 w-5" aria-hidden="true" />}
          title="Listing moderation"
          description="Approve or reject listings, feature approved items, and remove content that breaks the rules."
          milestone="Milestone 3"
        />
        <ComingSoonCard
          icon={<ClipboardList className="h-5 w-5" aria-hidden="true" />}
          title="Orders & transactions"
          description="Oversee orders, resolve stalled deliveries with manual overrides, and review refund requests."
          milestone="Milestone 6"
        />
      </div>
    </RequireAuth>
  );
}
