"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import {
  ArrowRight,
  Ban,
  CheckCircle2,
  Clock,
  RefreshCw,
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
import type { Role } from "@/types";

const APPLICANT_ROLES: Role[] = ["user", "seller"];

export default function BecomeSellerPage() {
  return (
    <RequireAuth roles={APPLICANT_ROLES}>
      <BecomeSeller />
    </RequireAuth>
  );
}

function BecomeSeller() {
  const router = useRouter();
  const { profile, refresh: refreshProfile } = useAuthProfile();
  const isSeller = profile.role === "seller";
  const { data, loading, error, refresh } = useSellerApplications(!isSeller);

  useEffect(() => {
    if (profile.role !== "seller") return;
    router.replace(
      profile.sellerStatus === "approved"
        ? "/dashboard/seller"
        : "/dashboard/seller/status"
    );
  }, [profile.role, profile.sellerStatus, router]);

  const latest = data?.current ?? null;
  const approvedButBuyer = !isSeller && latest?.status === "approved";

  useEffect(() => {
    if (!approvedButBuyer) return;
    void refreshProfile();
  }, [approvedButBuyer, refreshProfile]);

  if (isSeller) {
    return <LoadingPanel label="Redirecting to your seller account…" />;
  }

  if (approvedButBuyer) {
    return (
      <>
        <DashboardHeader
          title="You're approved to sell"
          description="Your buyer account is being upgraded to a seller account."
        />
        <section className="rounded-3xl border border-emerald-200 bg-emerald-50 p-6 sm:p-8">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
            <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
          </span>
          <h2 className="mt-4 text-xl font-bold text-emerald-950">
            Seller application approved
          </h2>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-emerald-900">
            Your account is being refreshed to unlock the seller dashboard.
          </p>
          <Button className="mt-5" onClick={() => void refreshProfile()}>
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Continue to seller dashboard
          </Button>
        </section>
      </>
    );
  }

  if (loading && !data) {
    return (
      <>
        <DashboardHeader
          title="Become a seller"
          description="Apply to sell pre-owned goods on Bechedaw.com."
        />
        <LoadingPanel label="Checking your application status…" withSkeleton />
      </>
    );
  }

  if (error) {
    return (
      <>
        <DashboardHeader
          title="Become a seller"
          description="Apply to sell pre-owned goods on Bechedaw.com."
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

  if (latest?.status === "pending") {
    return (
      <>
        <DashboardHeader
          title="Application under review"
          description="Your request to become a seller is waiting for an administrator to review it."
        />
        <section className="rounded-3xl border border-amber-200 bg-amber-50 p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
              <Clock className="h-6 w-6" aria-hidden="true" />
            </span>
            <ApplicationStatusBadge status={latest.status} />
          </div>
          <h2 className="mt-4 text-xl font-bold text-amber-950">
            Your seller application is pending
          </h2>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-amber-900">
            We will notify you once an administrator reviews your business
            details and NID document. You can keep shopping as a buyer while
            you wait.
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
              Back to buyer dashboard
            </Link>
          </div>
        </section>
      </>
    );
  }

  const rejected = latest?.status === "rejected";

  return (
    <>
      <DashboardHeader
        badge={
          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-primary">
            <Store className="h-3.5 w-3.5" aria-hidden="true" />
            Seller onboarding
          </span>
        }
        title={rejected ? "Reapply to become a seller" : "Become a seller"}
        description={
          rejected
            ? "Update your details or upload a clearer document to submit a new application."
            : "Submit your business details and NID document to apply for a seller account."
        }
        actions={
          <Link
            href="/dashboard/user"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 text-sm font-semibold text-foreground transition-colors hover:bg-card-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
          >
            Buyer dashboard
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        }
      />

      {rejected && latest ? (
        <section className="mb-6 rounded-3xl border border-red-200 bg-red-50 p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-red-100 text-danger">
              <Ban className="h-6 w-6" aria-hidden="true" />
            </span>
            <ApplicationStatusBadge status={latest.status} />
          </div>
          <h2 className="mt-4 text-xl font-bold text-red-950">
            Your previous application was not approved
          </h2>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-red-900">
            You can still use your buyer account, and you can submit a corrected
            application below.
          </p>
          <div className="mt-6">
            <ApplicationSummary application={latest} />
          </div>
        </section>
      ) : (
        <section className="mb-6 rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-8">
          <h2 className="text-lg font-bold text-foreground">
            Why become a seller?
          </h2>
          <ul className="mt-3 space-y-2 text-sm leading-relaxed text-muted">
            <li>• List pre-owned items for buyers across Bangladesh.</li>
            <li>• Manage your shop from a dedicated seller dashboard.</li>
            <li>• Every seller is verified by an administrator before listing.</li>
          </ul>
        </section>
      )}

      <SellerApplicationForm
        initialBusinessName={latest?.businessName ?? profile.businessName ?? ""}
        initialBusinessDescription={
          latest?.businessDescription ?? profile.businessDescription ?? ""
        }
        onSubmitted={() => refresh()}
      />
    </>
  );
}
