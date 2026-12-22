"use client";

import Link from "next/link";
import {
  ArrowRight,
  Ban,
  CheckCircle2,
  Clock,
  RefreshCw,
  ShieldAlert,
  Store,
} from "lucide-react";
import { RequireAuth, useAuthProfile } from "@/components/auth/RequireAuth";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import {
  ApplicationStatusBadge,
  ApplicationSummary,
} from "@/components/seller/ApplicationSummary";
import { SellerApplicationForm } from "@/components/seller/SellerApplicationForm";
import { Button } from "@/components/ui/button";
import { LoadingPanel } from "@/components/ui/loading-panel";
import { useSellerApplications } from "@/hooks/use-seller-applications";
import { formatDate } from "@/lib/utils";
import type { Role, SellerApplication } from "@/types";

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
  const isApproved = profile.sellerStatus === "approved" && !profile.isSuspended;
  const needsApplication = !isApproved && !profile.isSuspended;
  const { data, loading, error, refresh } = useSellerApplications(needsApplication);

  if (isApproved) {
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
            dashboard and manage your shop.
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

  if (loading && !data) {
    return (
      <>
        <DashboardHeader
          title="Seller application"
          description="Check your application status or submit the documents needed for review."
        />
        <LoadingPanel label="Loading your seller application…" withSkeleton />
      </>
    );
  }

  if (error) {
    return (
      <>
        <DashboardHeader
          title="Seller application"
          description="Check your application status or submit the documents needed for review."
        />
        <section className="rounded-3xl border border-red-200 bg-red-50 p-6 sm:p-8">
          <h2 className="text-lg font-bold text-red-950">
            We couldn&apos;t load your application
          </h2>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-red-900">
            {error.message}
          </p>
          <Button
            variant="outline"
            className="mt-5"
            onClick={() => void refresh()}
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Try again
          </Button>
        </section>
      </>
    );
  }

  const latest = data?.current ?? null;
  const history = data?.history ?? [];
  const rejected = profile.sellerStatus === "rejected";
  const awaitingReview = !rejected && latest?.status === "pending";

  if (awaitingReview && latest) {
    return (
      <>
        <DashboardHeader
          title="Application under review"
          description="Your seller application has been submitted and is waiting for an administrator to review it."
        />
        <section className="rounded-3xl border border-amber-200 bg-amber-50 p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
              <Clock className="h-6 w-6" aria-hidden="true" />
            </span>
            <ApplicationStatusBadge status={latest.status} />
          </div>
          <h2 className="mt-4 text-xl font-bold text-amber-950">
            Your seller account is awaiting review
          </h2>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-amber-900">
            An administrator will verify your NID document and business details
            before you can publish listings. You can keep using your buyer
            account while you wait.
          </p>
          <div className="mt-6">
            <ApplicationSummary application={latest} />
          </div>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <Button variant="outline" onClick={() => void refresh()}>
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Refresh status
            </Button>
            <Link
              href="/dashboard/user"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 text-sm font-semibold text-foreground shadow-sm transition-colors hover:bg-card-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
            >
              Go to buyer dashboard
            </Link>
          </div>
        </section>
        {history.length > 1 ? <ApplicationHistory history={history} /> : null}
      </>
    );
  }

  return (
    <>
      <DashboardHeader
        title={rejected ? "Seller application needs attention" : "Complete your seller application"}
        description={
          rejected
            ? "Review the decision below and reapply with updated details or a clearer document."
            : "Submit your business details and NID document to start the seller verification process."
        }
      />

      {rejected ? (
        <section className="mb-6 rounded-3xl border border-red-200 bg-red-50 p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-red-100 text-danger">
              <Ban className="h-6 w-6" aria-hidden="true" />
            </span>
            {latest ? <ApplicationStatusBadge status={latest.status} /> : null}
          </div>
          <h2 className="mt-4 text-xl font-bold text-red-950">
            Your seller application was not approved
          </h2>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-red-900">
            Selling features remain unavailable until your application is
            approved. You can still shop and manage your buyer account, and you
            can reapply below.
          </p>
          {latest ? (
            <div className="mt-6">
              <ApplicationSummary application={latest} />
            </div>
          ) : null}
        </section>
      ) : (
        <section className="mb-6 rounded-3xl border border-amber-200 bg-amber-50 p-6 sm:p-8">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
            <Clock className="h-6 w-6" aria-hidden="true" />
          </span>
          <h2 className="mt-4 text-xl font-bold text-amber-950">
            Verify your seller account
          </h2>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-amber-900">
            Your seller account is not approved yet. Submit the application form
            below so an administrator can review your business and identity
            document.
          </p>
        </section>
      )}

      <SellerApplicationForm
        initialBusinessName={latest?.businessName ?? profile.businessName ?? ""}
        initialBusinessDescription={
          latest?.businessDescription ?? profile.businessDescription ?? ""
        }
        onSubmitted={() => refresh()}
      />

      {history.length > 0 ? <ApplicationHistory history={history} /> : null}
    </>
  );
}

function ApplicationHistory({ history }: { history: SellerApplication[] }) {
  return (
    <section className="mt-8">
      <h2 className="text-lg font-bold text-foreground">Application history</h2>
      <ul className="mt-4 space-y-3">
        {history.map((application) => (
          <li
            key={application.id}
            className="rounded-2xl border border-border bg-card p-4 shadow-sm"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-foreground">
                  {application.businessName}
                </p>
                <p className="text-xs text-muted">
                  Submitted {formatDate(application.createdAt)}
                </p>
              </div>
              <ApplicationStatusBadge status={application.status} />
            </div>
            {application.status === "rejected" && application.rejectionReason ? (
              <p className="mt-2 text-sm text-red-800">
                Reason: {application.rejectionReason}
              </p>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
}
