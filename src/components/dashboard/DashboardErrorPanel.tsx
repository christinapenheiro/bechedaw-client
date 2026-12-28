import { AlertTriangle, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";

interface DashboardErrorPanelProps {
  message: string;
  onRetry: () => void;
  /** Compact banner used when older data can still be shown. */
  compact?: boolean;
  className?: string;
}

export function DashboardErrorPanel({
  message,
  onRetry,
  compact = false,
  className,
}: DashboardErrorPanelProps) {
  return (
    <div
      role="alert"
      className={cn(
        "rounded-3xl border border-red-200 bg-red-50 text-red-800",
        compact
          ? "flex flex-wrap items-center justify-between gap-3 px-5 py-3"
          : "flex flex-col items-center justify-center gap-3 px-6 py-10 text-center",
        className
      )}
    >
      <div
        className={cn(
          "flex items-center gap-2 text-sm",
          compact ? "min-w-0" : "flex-col"
        )}
      >
        <AlertTriangle className="h-5 w-5 shrink-0" aria-hidden="true" />
        <p className={compact ? "min-w-0" : "max-w-md leading-relaxed"}>{message}</p>
      </div>
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-white px-3 text-xs font-semibold text-red-800 transition-colors hover:bg-red-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-300"
      >
        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
        Retry
      </button>
    </div>
  );
}
