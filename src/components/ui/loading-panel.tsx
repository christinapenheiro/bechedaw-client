import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface LoadingPanelProps {
  label?: string;
  className?: string;
  /** Renders card-shaped skeleton placeholders below the spinner. */
  withSkeleton?: boolean;
}

export function LoadingPanel({
  label = "Loading…",
  className,
  withSkeleton = false,
}: LoadingPanelProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "flex flex-col items-center justify-center gap-4 rounded-2xl border border-border bg-card px-6 py-12 text-center",
        className
      )}
    >
      <Loader2 className="h-6 w-6 animate-spin text-primary" aria-hidden="true" />
      <p className="text-sm font-medium text-muted">{label}</p>
      {withSkeleton ? (
        <div className="w-full max-w-2xl space-y-3 pt-2" aria-hidden="true">
          <div className="h-4 w-2/3 animate-pulse rounded-full bg-card-muted" />
          <div className="h-4 w-full animate-pulse rounded-full bg-card-muted" />
          <div className="h-4 w-5/6 animate-pulse rounded-full bg-card-muted" />
          <div className="grid gap-3 pt-3 sm:grid-cols-3">
            <div className="h-20 animate-pulse rounded-xl bg-card-muted" />
            <div className="h-20 animate-pulse rounded-xl bg-card-muted" />
            <div className="h-20 animate-pulse rounded-xl bg-card-muted" />
          </div>
        </div>
      ) : null}
    </div>
  );
}
