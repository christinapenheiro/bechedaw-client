import type { ReactNode } from "react";

interface DashboardHeaderProps {
  title: string;
  description?: string;
  badge?: ReactNode;
  actions?: ReactNode;
}

export function DashboardHeader({
  title,
  description,
  badge,
  actions,
}: DashboardHeaderProps) {
  return (
    <header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="space-y-1.5">
        {badge ? <div className="flex items-center gap-2">{badge}</div> : null}
        <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
          {title}
        </h1>
        {description ? (
          <p className="max-w-2xl text-sm leading-relaxed text-muted">{description}</p>
        ) : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap gap-2">{actions}</div> : null}
    </header>
  );
}

interface ComingSoonCardProps {
  icon: ReactNode;
  title: string;
  description: string;
  milestone: string;
}

export function ComingSoonCard({
  icon,
  title,
  description,
  milestone,
}: ComingSoonCardProps) {
  return (
    <article className="rounded-3xl border border-dashed border-border bg-card/70 p-6">
      <div className="flex items-start justify-between gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-card-muted text-stone-600">
          {icon}
        </span>
        <span className="rounded-full bg-card-muted px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-muted">
          {milestone}
        </span>
      </div>
      <h2 className="mt-4 text-base font-bold text-foreground">{title}</h2>
      <p className="mt-1.5 text-sm leading-relaxed text-muted">{description}</p>
    </article>
  );
}
