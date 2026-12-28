import type { ReactNode } from "react";
import { BarChart3 } from "lucide-react";
import { cn } from "@/lib/utils";

interface ChartCardProps {
  title: string;
  description?: string;
  action?: ReactNode;
  loading?: boolean;
  isEmpty?: boolean;
  emptyMessage?: string;
  className?: string;
  children: ReactNode;
}

function ChartSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex h-[240px] w-full flex-col justify-end gap-3"
    >
      <span className="sr-only">Loading chart…</span>
      <div className="flex h-full items-end gap-2" aria-hidden="true">
        <div className="h-[35%] flex-1 animate-pulse rounded-t-lg bg-card-muted" />
        <div className="h-[60%] flex-1 animate-pulse rounded-t-lg bg-card-muted" />
        <div className="h-[45%] flex-1 animate-pulse rounded-t-lg bg-card-muted" />
        <div className="h-[75%] flex-1 animate-pulse rounded-t-lg bg-card-muted" />
        <div className="h-[55%] flex-1 animate-pulse rounded-t-lg bg-card-muted" />
        <div className="h-[85%] flex-1 animate-pulse rounded-t-lg bg-card-muted" />
      </div>
    </div>
  );
}

function EmptyChart({ message }: { message: string }) {
  return (
    <div className="flex h-[240px] w-full flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border bg-card-muted/40 px-4 text-center">
      <BarChart3 className="h-6 w-6 text-muted" aria-hidden="true" />
      <p className="max-w-xs text-xs leading-relaxed text-muted">{message}</p>
    </div>
  );
}

/**
 * Card wrapper for dashboard charts with built-in loading skeleton and empty
 * state so every chart has consistent responsive behavior.
 */
export function ChartCard({
  title,
  description,
  action,
  loading = false,
  isEmpty = false,
  emptyMessage = "No data for this period yet.",
  className,
  children,
}: ChartCardProps) {
  return (
    <section
      className={cn(
        "flex min-w-0 flex-col rounded-3xl border border-border bg-card p-5 shadow-sm",
        className
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-sm font-bold text-foreground">{title}</h3>
          {description ? (
            <p className="mt-1 text-xs leading-relaxed text-muted">
              {description}
            </p>
          ) : null}
        </div>
        {action ? <div className="shrink-0">{action}</div> : null}
      </div>
      <div className="mt-4 flex-1">
        {loading ? (
          <ChartSkeleton />
        ) : isEmpty ? (
          <EmptyChart message={emptyMessage} />
        ) : (
          children
        )}
      </div>
    </section>
  );
}
