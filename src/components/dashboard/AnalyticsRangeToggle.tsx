"use client";

import { cn } from "@/lib/utils";
import type { AnalyticsMonths } from "@/types";

const RANGE_OPTIONS: AnalyticsMonths[] = [6, 12];

interface AnalyticsRangeToggleProps {
  value: AnalyticsMonths;
  onChange: (value: AnalyticsMonths) => void;
  disabled?: boolean;
}

/** Accessible 6/12-month range switch for analytics dashboards. */
export function AnalyticsRangeToggle({
  value,
  onChange,
  disabled = false,
}: AnalyticsRangeToggleProps) {
  return (
    <div
      role="group"
      aria-label="Analytics time range"
      className="inline-flex items-center rounded-xl border border-border bg-card p-1 shadow-sm"
    >
      {RANGE_OPTIONS.map((months) => {
        const isActive = value === months;
        return (
          <button
            key={months}
            type="button"
            aria-pressed={isActive}
            disabled={disabled}
            onClick={() => {
              if (!isActive) onChange(months);
            }}
            className={cn(
              "rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-60",
              isActive
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-muted hover:bg-card-muted hover:text-foreground"
            )}
          >
            {months} months
          </button>
        );
      })}
    </div>
  );
}
