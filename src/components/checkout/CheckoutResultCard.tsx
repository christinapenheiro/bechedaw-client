import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type CheckoutResultTone = "success" | "danger" | "warning";

export const RESULT_PRIMARY_ACTION =
  "inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/30";

export const RESULT_SECONDARY_ACTION =
  "inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-border bg-card px-5 text-sm font-semibold text-foreground transition-colors hover:bg-card-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25";

const TONE_STYLES: Record<
  CheckoutResultTone,
  { iconWrap: string; eyebrow: string; panel: string }
> = {
  success: {
    iconWrap: "bg-emerald-100 text-emerald-700",
    eyebrow: "text-emerald-700",
    panel: "border-emerald-200",
  },
  danger: {
    iconWrap: "bg-red-100 text-red-700",
    eyebrow: "text-red-700",
    panel: "border-red-200",
  },
  warning: {
    iconWrap: "bg-amber-100 text-amber-700",
    eyebrow: "text-amber-700",
    panel: "border-amber-200",
  },
};

interface CheckoutResultCardProps {
  tone: CheckoutResultTone;
  icon: ReactNode;
  eyebrow: string;
  title: string;
  description: string;
  children?: ReactNode;
  actions?: ReactNode;
}

/**
 * Shared, accessible confirmation/outcome card for the `/checkout/success`,
 * `/checkout/fail` and `/checkout/cancel` status pages.
 */
export function CheckoutResultCard({
  tone,
  icon,
  eyebrow,
  title,
  description,
  children,
  actions,
}: CheckoutResultCardProps) {
  const styles = TONE_STYLES[tone];
  const titleId = "checkout-result-title";

  return (
    <section
      aria-labelledby={titleId}
      className={cn(
        "mx-auto max-w-2xl rounded-3xl border bg-card p-6 text-center shadow-sm sm:p-10",
        styles.panel
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "mx-auto flex h-16 w-16 items-center justify-center rounded-2xl",
          styles.iconWrap
        )}
      >
        {icon}
      </span>
      <p
        className={cn(
          "mt-6 text-xs font-semibold uppercase tracking-wider",
          styles.eyebrow
        )}
      >
        {eyebrow}
      </p>
      <h1
        id={titleId}
        className="mt-2 text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl"
      >
        {title}
      </h1>
      <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-muted">
        {description}
      </p>

      {children ? <div className="mt-6 text-left">{children}</div> : null}

      {actions ? (
        <div className="mt-7 flex flex-wrap justify-center gap-3">{actions}</div>
      ) : null}
    </section>
  );
}
