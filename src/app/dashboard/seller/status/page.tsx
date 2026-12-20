"use client";

import Link from "next/link";
import { ArrowRight, Ban, CheckCircle2, Clock, ShieldAlert, Store } from "lucide-react";
import { RequireAuth, useAuthProfile } from "@/components/auth/RequireAuth";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import type { Role } from "@/types";

const SELLER_ROLES: Role[] = ["seller"];

export default function SellerStatusPage() {
  return (
    <RequireAuth roles={SELLER_ROLES}>
      <SellerStatus />
    </RequireAuth>
  );
}

function SellerStatus() {
  const { profile } = useAuthProfile();

  if (profile.sellerStatus === "approved" && !profile.isSuspended) {
    return (
      <>
        <DashboardHeader
          title="Seller account approved"
          description="You're all set! Your seller account is approved and your workspace is ready."
        />
        <section className="rounded-3xl border border-emerald-200 bg-emerald-50 p-6 sm:p-8">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
            <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
          </span>
          <h2 className="mt-4 text-xl font-bold text-emerald-950">Approved seller</h2>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-emerald-900">
            Your account has been approved. You can now open your seller
            dashboard and manage your shop. Listing creation tools will arrive
            in Milestone 3.
          </p>
          <Link
            href="/dashboard/seller"
            className="mt-5 inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/30"
          >
            <Store className="h-4 w-4" aria-hidden="true" />
            Go to seller dashboard
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </section>
      </>
    );
  }

  if (profile.isSuspended) {
    return (
      <>
        <DashboardHeader
          title="Seller account suspended"
          description="Your seller account is temporarily suspended."
        />
        <section className="rounded-3xl border border-red-200 bg-red-50 p-6 sm:p-8">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-red-100 text-danger">
            <ShieldAlert className="h-6 w-6" aria-hidden="true" />
          </span>
          <h2 className="mt-4 text-xl font-bold text-red-950">Selling is paused</h2>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-red-900">
            While your seller account is suspended you cannot publish or manage
            listings. If you have questions about this decision, please reach
            out to our support team.
          </p>
          <Link
            href="/contact"
            className="mt-5 inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-danger px-5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-red-800 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-red-300/50"
          >
            Contact support
          </Link>
        </section>
      </>
    );
  }

  const rejected = profile.sellerStatus === "rejected";

  return (
    <>
      <DashboardHeader
        title={rejected ? "Seller application needs attention" : "Seller application pending"}
        description="You can access your account, but selling features stay locked until your account is approved."
      />
      <section
        className={
          rejected
            ? "rounded-3xl border border-red-200 bg-red-50 p-6 sm:p-8"
            : "rounded-3xl border border-amber-200 bg-amber-50 p-6 sm:p-8"
        }
      >
        <span
          className={
            rejected
              ? "flex h-12 w-12 items-center justify-center rounded-2xl bg-red-100 text-danger"
              : "flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-700"
          }
        >
          {rejected ? (
            <Ban className="h-6 w-6" aria-hidden="true" />
          ) : (
            <Clock className="h-6 w-6" aria-hidden="true" />
          )}
        </span>
        <h2
          className={
            rejected
              ? "mt-4 text-xl font-bold text-red-950"
              : "mt-4 text-xl font-bold text-amber-950"
          }
        >
          {rejected ? "Your seller application was not approved" : "Your seller account is awaiting review"}
        </h2>
        <p
          className={
            rejected
              ? "mt-2 max-w-xl text-sm leading-relaxed text-red-900"
              : "mt-2 max-w-xl text-sm leading-relaxed text-amber-900"
          }
        >
          {rejected
            ? "An administrator has not approved your seller account, so selling features remain unavailable. Please contact support if you would like to understand the decision or re-apply."
            : "An administrator will review your account before you can publish listings. While you wait, you can update your seller profile details and explore the marketplace as a buyer."}
        </p>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          {!rejected ? (
            <Link
              href="/dashboard/user"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/30"
            >
              Go to buyer dashboard
            </Link>
          ) : null}
          <Link
            href="/contact"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-border bg-card px-5 text-sm font-semibold text-foreground shadow-sm transition-colors hover:bg-card-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
          >
            Contact support
          </Link>
        </div>
      </section>

      <p className="mt-5 text-xs leading-relaxed text-muted">
        Note: the seller application and document review workflow arrives in
        Milestone 2. Approval decisions in the meantime are handled by platform
        administrators.
      </p>
    </>
  );
}
