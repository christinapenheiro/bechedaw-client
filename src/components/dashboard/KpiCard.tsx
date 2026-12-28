import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRight, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

const TONES = {
  default: "bg-card-muted text-stone-700",
  primary: "bg-primary/10 text-primary",
  success: "bg-emerald-50 text-emerald-700",
  warning: "bg-amber-50 text-amber-700",
  danger: "bg-red-50 text-red-700",
  info: "bg-sky-50 text-sky-700",
} as const;

export type KpiTone = keyof typeof TONES;

interface KpiCardProps {
  label: string;
  value: ReactNode;
  hint?: string;
  icon: LucideIcon;
  tone?: KpiTone;
  href?: string;
  linkLabel?: string;
  loading?: boolean;
}

/**
 * Dashboard KPI tile with a built-in loading skeleton. When `href` is set the
 * whole tile becomes a link to the detailed view.
 */
export function KpiCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "default",
  href,
  linkLabel,
  loading = false,
}: KpiCardProps) {
  const inner = (
    <>
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted">
          {label}
        </p>
        <span
          className={cn(
            "flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl",
            TONES[tone]
          )}
        >
          <Icon className="h-4 w-4" aria-hidden="true" />
        </span>
      </div>
      {loading ? (
        <div aria-hidden="true" className="mt-3 space-y-2">
          <div className="h-7 w-28 animate-pulse rounded-lg bg-card-muted" />
          <div className="h-3 w-40 animate-pulse rounded-full bg-card-muted" />
        </div>
      ) : (
        <>
          <p className="mt-2.5 break-words text-2xl font-extrabold tracking-tight text-foreground">
            {value}
          </p>
          {hint ? (
            <p className="mt-1 text-xs leading-relaxed text-muted">{hint}</p>
          ) : null}
        </>
      )}
      {href && linkLabel ? (
        <p className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-primary">
          {linkLabel}
          <ArrowRight
            className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
            aria-hidden="true"
          />
        </p>
      ) : null}
    </>
  );

  const baseClass =
    "flex min-w-0 flex-col rounded-3xl border border-border bg-card p-5 shadow-sm";

  if (href) {
    return (
      <Link
        href={href}
        className={cn(
          baseClass,
          "group transition-colors hover:border-primary/40 hover:bg-primary/[0.03] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20"
        )}
      >
        {inner}
      </Link>
    );
  }

  return <div className={baseClass}>{inner}</div>;
}
