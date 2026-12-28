"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Store,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { SellerDirectory } from "@/components/admin/SellerDirectory";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { ApplicationStatusBadge } from "@/components/seller/ApplicationSummary";
import { Button } from "@/components/ui/button";
import { LoadingPanel } from "@/components/ui/loading-panel";
import { Textarea } from "@/components/ui/textarea";
import { ApiClientError } from "@/lib/api";
import { cn, formatDate, formatFileSize } from "@/lib/utils";
import {
  fetchAdminSellerApplications,
  fetchAdminSellerDocumentUrl,
  reviewSellerApplication,
} from "@/services/seller-applications";
import type {
  AdminSellerApplication,
  PaginationMeta,
  Role,
  SellerApplicationStatus,
} from "@/types";

const ADMIN_ROLES: Role[] = ["admin"];
const PAGE_LIMIT = 10;

type StatusFilter = "all" | SellerApplicationStatus;
type SellerTab = "applications" | "directory";

const FILTERS: { value: StatusFilter; label: string }[] = [
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
  { value: "all", label: "All" },
];

export default function AdminSellersPage() {
  return (
    <RequireAuth roles={ADMIN_ROLES}>
      <AdminSellers />
    </RequireAuth>
  );
}

function AdminSellers() {
  const [activeTab, setActiveTab] = useState<SellerTab>("applications");

  return (
    <>
      <DashboardHeader
        badge={
          <span className="inline-flex items-center gap-1.5 rounded-full bg-stone-900 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-white">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Administrator
          </span>
        }
        title="Sellers"
        description="Review seller applications and private NID documents, then manage seller accounts, suspensions, and their listings and sales."
        actions={
          <Link
            href="/dashboard/admin"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 text-sm font-semibold text-foreground transition-colors hover:bg-card-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Admin dashboard
          </Link>
        }
      />

      <div
        role="tablist"
        aria-label="Seller management sections"
        className="mb-6 flex flex-wrap gap-2"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "applications"}
          onClick={() => setActiveTab("applications")}
          className={cn(
            "inline-flex h-10 items-center gap-2 rounded-xl border px-4 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25",
            activeTab === "applications"
              ? "border-primary bg-primary text-primary-foreground shadow-sm"
              : "border-border bg-card text-foreground hover:bg-card-muted"
          )}
        >
          <FileText className="h-4 w-4" aria-hidden="true" />
          Applications
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "directory"}
          onClick={() => setActiveTab("directory")}
          className={cn(
            "inline-flex h-10 items-center gap-2 rounded-xl border px-4 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25",
            activeTab === "directory"
              ? "border-primary bg-primary text-primary-foreground shadow-sm"
              : "border-border bg-card text-foreground hover:bg-card-muted"
          )}
        >
          <Store className="h-4 w-4" aria-hidden="true" />
          Seller directory
        </button>
      </div>

      {activeTab === "directory" ? (
        <SellerDirectory />
      ) : (
        <SellerApplicationsQueue />
      )}
    </>
  );
}

function SellerApplicationsQueue() {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("pending");
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<AdminSellerApplication[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | undefined>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiClientError | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  const [documentLinks, setDocumentLinks] = useState<Record<string, string>>({});
  const [loadingDocId, setLoadingDocId] = useState<string | null>(null);
  const [confirmApproveId, setConfirmApproveId] = useState<string | null>(null);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [rejectError, setRejectError] = useState<string | null>(null);
  const [processingId, setProcessingId] = useState<string | null>(null);

  const requestIdRef = useRef(0);

  useEffect(() => {
    const requestId = ++requestIdRef.current;
    let cancelled = false;

    async function load(): Promise<void> {
      try {
        const result = await fetchAdminSellerApplications({
          status: statusFilter === "all" ? undefined : statusFilter,
          page,
          limit: PAGE_LIMIT,
        });
        if (cancelled || requestId !== requestIdRef.current) return;
        setItems(result.items);
        setMeta(result.meta);
        setError(null);
      } catch (err) {
        if (cancelled || requestId !== requestIdRef.current) return;
        setError(
          err instanceof ApiClientError
            ? err
            : new ApiClientError(
                500,
                "UNKNOWN",
                "Unable to load seller applications."
              )
        );
      } finally {
        if (!cancelled && requestId === requestIdRef.current) setLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [statusFilter, page, reloadToken]);

  function reload() {
    setLoading(true);
    setReloadToken((token) => token + 1);
  }

  function handleFilterChange(next: StatusFilter) {
    if (next === statusFilter) return;
    setLoading(true);
    setStatusFilter(next);
    setPage(1);
    setConfirmApproveId(null);
    setRejectingId(null);
    setRejectError(null);
  }

  async function handleViewDocument(application: AdminSellerApplication) {
    if (!application.nidOrDocument) {
      toast.error("This application has no identity document to view.");
      return;
    }
    setLoadingDocId(application.id);
    try {
      const result = await fetchAdminSellerDocumentUrl(application.id);
      setDocumentLinks((prev) => ({
        ...prev,
        [application.id]: result.signedUrl,
      }));
      toast.success(
        `Secure link ready. It expires in ${Math.max(1, Math.round(result.expiresIn / 60))} minutes.`
      );
    } catch (err) {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : "Could not generate a secure document link."
      );
    } finally {
      setLoadingDocId(null);
    }
  }

  async function afterReview() {
    setConfirmApproveId(null);
    setRejectingId(null);
    setRejectReason("");
    setRejectError(null);
    if (items.length === 1 && page > 1) {
      setLoading(true);
      setPage((current) => current - 1);
    } else {
      reload();
    }
  }

  async function handleApprove(application: AdminSellerApplication) {
    setProcessingId(application.id);
    try {
      await reviewSellerApplication(application.id, { decision: "approved" });
      toast.success(
        `Approved ${application.applicant?.name ?? application.businessName}'s seller application.`
      );
      await afterReview();
    } catch (err) {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : "Could not approve this application. Please try again."
      );
    } finally {
      setProcessingId(null);
    }
  }

  async function handleReject(application: AdminSellerApplication) {
    const reason = rejectReason.trim();
    if (reason.length < 3) {
      setRejectError("Please provide a rejection reason (at least 3 characters).");
      return;
    }
    setRejectError(null);
    setProcessingId(application.id);
    try {
      await reviewSellerApplication(application.id, {
        decision: "rejected",
        rejectionReason: reason,
      });
      toast.success(
        `Rejected ${application.applicant?.name ?? application.businessName}'s seller application.`
      );
      await afterReview();
    } catch (err) {
      const message =
        err instanceof ApiClientError
          ? err.message
          : "Could not reject this application. Please try again.";
      setRejectError(message);
      toast.error(message);
    } finally {
      setProcessingId(null);
    }
  }

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center gap-2">
        {FILTERS.map((filter) => (
          <button
            key={filter.value}
            type="button"
            onClick={() => handleFilterChange(filter.value)}
            aria-pressed={statusFilter === filter.value}
            className={cn(
              "h-10 rounded-xl border px-4 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25",
              statusFilter === filter.value
                ? "border-primary bg-primary text-primary-foreground shadow-sm"
                : "border-border bg-card text-foreground hover:bg-card-muted"
            )}
          >
            {filter.label}
          </button>
        ))}
        <Button
          variant="ghost"
          className="ml-auto"
          loading={loading && items.length > 0}
          onClick={reload}
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          Refresh
        </Button>
      </div>

      {loading && items.length === 0 ? (
        <LoadingPanel label="Loading seller applications..." withSkeleton />
      ) : error ? (
        <section
          role="alert"
          className="rounded-3xl border border-red-200 bg-red-50 p-6 sm:p-8"
        >
          <h2 className="text-lg font-bold text-red-950">
            We couldn&apos;t load seller applications
          </h2>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-red-900">
            {error.message}
          </p>
          <Button variant="outline" className="mt-5" onClick={reload}>
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Try again
          </Button>
        </section>
      ) : items.length === 0 ? (
        <section className="rounded-3xl border border-dashed border-border bg-card/70 p-8 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-card-muted text-stone-600">
            <Clock className="h-6 w-6" aria-hidden="true" />
          </span>
          <h2 className="mt-4 text-lg font-bold text-foreground">
            No {statusFilter === "all" ? "" : statusFilter} applications
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">
            {statusFilter === "pending"
              ? "New seller applications will appear here as soon as they are submitted."
              : "There are no seller applications matching this filter right now."}
          </p>
        </section>
      ) : (
        <ul className="space-y-5">
          {items.map((application) => {
            const applicant = application.applicant;
            const isProcessing = processingId === application.id;
            const signedUrl = documentLinks[application.id];
            const isRejecting = rejectingId === application.id;
            const isConfirming = confirmApproveId === application.id;

            return (
              <li
                key={application.id}
                className="rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg font-bold text-foreground">
                        {application.businessName}
                      </h2>
                      <ApplicationStatusBadge status={application.status} />
                      {application.applicationType === "admin_promoted" ? (
                        <span className="inline-flex items-center rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary ring-1 ring-primary/20">
                          Admin promoted
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-1 text-sm text-muted">
                      {applicant ? (
                        <>
                          {applicant.name} - {applicant.email}
                        </>
                      ) : (
                        "Applicant account unavailable"
                      )}
                    </p>
                    {applicant &&
                    (applicant.isBanned || applicant.isSuspended) ? (
                      <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700 ring-1 ring-red-200">
                        <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                        {applicant.isBanned
                          ? "Applicant is banned"
                          : "Applicant is suspended"}
                      </p>
                    ) : null}
                  </div>
                  <div className="text-right text-xs text-muted">
                    <p>Submitted {formatDate(application.createdAt)}</p>
                    {application.reviewedAt ? (
                      <p className="mt-1">
                        Reviewed {formatDate(application.reviewedAt)}
                      </p>
                    ) : null}
                  </div>
                </div>

                <div className="mt-4 grid gap-4 lg:grid-cols-2">
                  <div className="rounded-2xl border border-border bg-card-muted/40 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                      Business description
                    </p>
                    <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-foreground">
                      {application.businessDescription ||
                        "No business description was provided."}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-border bg-card-muted/40 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                      Private NID document
                    </p>
                    {application.nidOrDocument ? (
                      <>
                        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-foreground">
                          <span className="inline-flex items-center gap-1.5 font-medium">
                            <FileText
                              className="h-4 w-4 text-primary"
                              aria-hidden="true"
                            />
                            {application.nidOrDocument.mimeType}
                          </span>
                          <span className="text-xs text-muted">
                            {formatFileSize(application.nidOrDocument.sizeBytes)}
                          </span>
                        </div>
                        <div className="mt-3 flex flex-wrap items-center gap-3">
                          <Button
                            variant="outline"
                            size="sm"
                            loading={loadingDocId === application.id}
                            onClick={() => void handleViewDocument(application)}
                          >
                            <ShieldCheck
                              className="h-4 w-4"
                              aria-hidden="true"
                            />
                            {loadingDocId === application.id
                              ? "Generating link..."
                              : "Generate secure link"}
                          </Button>
                          {signedUrl ? (
                            <a
                              href={signedUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20"
                            >
                              <ExternalLink
                                className="h-4 w-4"
                                aria-hidden="true"
                              />
                              Open NID document
                            </a>
                          ) : null}
                        </div>
                        {signedUrl ? (
                          <p className="mt-2 text-xs text-muted">
                            This link is short-lived and only works while signed
                            in as an administrator with access.
                          </p>
                        ) : (
                          <p className="mt-2 text-xs text-muted">
                            Generate a short-lived signed link to view the
                            private document. It is never exposed publicly.
                          </p>
                        )}
                      </>
                    ) : (
                      <p className="mt-2 rounded-2xl border border-dashed border-border bg-card px-4 py-3 text-sm leading-relaxed text-muted">
                        No identity document is on file for this application.
                        {application.applicationType === "admin_promoted"
                          ? " This seller was promoted directly by an administrator."
                          : " No NID document was submitted."}
                      </p>
                    )}
                  </div>
                </div>

                {application.status === "rejected" &&
                application.rejectionReason ? (
                  <div className="mt-4 rounded-2xl border border-red-200 bg-red-50 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wider text-red-700">
                      Rejection reason
                    </p>
                    <p className="mt-1.5 text-sm leading-relaxed text-red-900">
                      {application.rejectionReason}
                    </p>
                  </div>
                ) : null}

                {application.status === "pending" ? (
                  <div className="mt-5 border-t border-border pt-4">
                    {isConfirming ? (
                      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
                        <p className="text-sm font-medium text-emerald-950">
                          Approve this application? The applicant will become an
                          approved seller and gain seller dashboard access.
                        </p>
                        <div className="mt-3 flex flex-wrap gap-2">
                          <Button
                            size="sm"
                            loading={isProcessing}
                            onClick={() => void handleApprove(application)}
                          >
                            <CheckCircle2
                              className="h-4 w-4"
                              aria-hidden="true"
                            />
                            {isProcessing
                              ? "Approving..."
                              : "Confirm approval"}
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={isProcessing}
                            onClick={() => setConfirmApproveId(null)}
                          >
                            Cancel
                          </Button>
                        </div>
                      </div>
                    ) : isRejecting ? (
                      <div className="rounded-2xl border border-red-200 bg-red-50 p-4">
                        <label
                          htmlFor={`reject-reason-${application.id}`}
                          className="block text-sm font-medium text-red-950"
                        >
                          Rejection reason
                          <span className="ml-0.5 text-danger" aria-hidden="true">
                            *
                          </span>
                        </label>
                        <Textarea
                          id={`reject-reason-${application.id}`}
                          rows={3}
                          value={rejectReason}
                          onChange={(event) => {
                            setRejectReason(event.target.value);
                            if (rejectError) setRejectError(null);
                          }}
                          placeholder="Explain why this application is being rejected so the applicant can correct it."
                          invalid={Boolean(rejectError)}
                          className="mt-1.5"
                        />
                        {rejectError ? (
                          <p role="alert" className="mt-1.5 text-sm text-danger">
                            {rejectError}
                          </p>
                        ) : null}
                        <div className="mt-3 flex flex-wrap gap-2">
                          <Button
                            size="sm"
                            variant="danger"
                            loading={isProcessing}
                            onClick={() => void handleReject(application)}
                          >
                            <XCircle className="h-4 w-4" aria-hidden="true" />
                            {isProcessing
                              ? "Rejecting..."
                              : "Confirm rejection"}
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={isProcessing}
                            onClick={() => {
                              setRejectingId(null);
                              setRejectReason("");
                              setRejectError(null);
                            }}
                          >
                            Cancel
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        <Button
                          size="sm"
                          onClick={() => {
                            setConfirmApproveId(application.id);
                            setRejectingId(null);
                          }}
                        >
                          <CheckCircle2
                            className="h-4 w-4"
                            aria-hidden="true"
                          />
                          Approve
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-danger"
                          onClick={() => {
                            setRejectingId(application.id);
                            setRejectReason("");
                            setRejectError(null);
                            setConfirmApproveId(null);
                          }}
                        >
                          <XCircle className="h-4 w-4" aria-hidden="true" />
                          Reject
                        </Button>
                      </div>
                    )}
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}

      {meta && meta.totalPages > 1 ? (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-3 text-sm">
          <p className="text-muted">
            Page {meta.page} of {meta.totalPages} - {meta.total}{" "}
            {meta.total === 1 ? "application" : "applications"}
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1 || loading}
              onClick={() => {
                setLoading(true);
                setPage((current) => Math.max(1, current - 1));
              }}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= meta.totalPages || loading}
              onClick={() => {
                setLoading(true);
                setPage((current) => current + 1);
              }}
            >
              Next
            </Button>
          </div>
        </div>
      ) : null}
    </>
  );
}
