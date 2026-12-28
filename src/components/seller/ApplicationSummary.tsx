import { CheckCircle2, Clock, FileText, XCircle } from "lucide-react";
import { formatDate, formatFileSize } from "@/lib/utils";
import type { SellerApplication } from "@/types";

const STATUS_STYLES: Record<
  SellerApplication["status"],
  { label: string; className: string; icon: typeof Clock }
> = {
  pending: {
    label: "Pending review",
    className: "bg-amber-100 text-amber-800 ring-amber-200",
    icon: Clock,
  },
  approved: {
    label: "Approved",
    className: "bg-emerald-100 text-emerald-800 ring-emerald-200",
    icon: CheckCircle2,
  },
  rejected: {
    label: "Rejected",
    className: "bg-red-100 text-red-800 ring-red-200",
    icon: XCircle,
  },
};

const DOCUMENT_LABELS: Record<string, string> = {
  "image/jpeg": "JPEG image",
  "image/png": "PNG image",
  "application/pdf": "PDF document",
};

export function ApplicationStatusBadge({
  status,
}: {
  status: SellerApplication["status"];
}) {
  const config = STATUS_STYLES[status];
  const Icon = config.icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${config.className}`}
    >
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      {config.label}
    </span>
  );
}

interface ApplicationSummaryProps {
  application: SellerApplication;
}

export function ApplicationSummary({ application }: ApplicationSummaryProps) {
  return (
    <div className="space-y-4">
      <dl className="grid gap-3 text-sm sm:grid-cols-2">
        <div className="rounded-2xl border border-border bg-card p-4">
          <dt className="text-xs font-semibold uppercase tracking-wider text-muted">
            Business name
          </dt>
          <dd className="mt-1 font-semibold text-foreground">
            {application.businessName}
          </dd>
        </div>
        <div className="rounded-2xl border border-border bg-card p-4">
          <dt className="text-xs font-semibold uppercase tracking-wider text-muted">
            Submitted
          </dt>
          <dd className="mt-1 font-semibold text-foreground">
            {formatDate(application.createdAt)}
          </dd>
        </div>
      </dl>

      <div className="rounded-2xl border border-border bg-card p-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted">
          Business description
        </p>
        <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-foreground">
          {application.businessDescription}
        </p>
      </div>

      {application.nidOrDocument ? (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border border-border bg-card-muted/50 px-4 py-3 text-xs text-muted">
          <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
            <FileText className="h-4 w-4 text-primary" aria-hidden="true" />
            {DOCUMENT_LABELS[application.nidOrDocument.mimeType] ?? "Identity document"}
          </span>
          <span>{formatFileSize(application.nidOrDocument.sizeBytes)}</span>
          <span>Stored privately</span>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border border-border bg-card-muted/50 px-4 py-3 text-xs text-muted">
          <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
            <FileText className="h-4 w-4 text-primary" aria-hidden="true" />
            No identity document on file
          </span>
          <span>
            {application.applicationType === "admin_promoted"
              ? "Promoted by an administrator"
              : "No document was submitted"}
          </span>
        </div>
      )}

      {application.status === "rejected" && application.rejectionReason ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-red-700">
            Rejection reason
          </p>
          <p className="mt-1.5 text-sm leading-relaxed text-red-900">
            {application.rejectionReason}
          </p>
        </div>
      ) : null}

      {application.reviewedAt ? (
        <p className="text-xs text-muted">
          Reviewed on {formatDate(application.reviewedAt)}
        </p>
      ) : null}
    </div>
  );
}
