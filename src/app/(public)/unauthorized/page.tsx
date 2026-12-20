import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, LayoutDashboard, ShieldAlert } from "lucide-react";

export const metadata: Metadata = {
  title: "Unauthorized Access",
  description: "You do not have permission to view this page.",
};

export default function UnauthorizedPage() {
  return (
    <div className="mx-auto flex max-w-2xl flex-col items-center px-4 py-20 text-center sm:px-6 lg:py-28">
      <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-red-50 text-danger ring-1 ring-red-100">
        <ShieldAlert className="h-8 w-8" aria-hidden="true" />
      </span>
      <p className="mt-6 text-xs font-semibold uppercase tracking-wider text-danger">
        403 · Unauthorized access
      </p>
      <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
        You don&apos;t have permission to view this page.
      </h1>
      <p className="mt-3 max-w-lg text-base leading-relaxed text-stone-600">
        This area is restricted to a different account role, or your seller
        account has not been approved yet. If you believe this is a mistake,
        our support team can help.
      </p>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Link
          href="/dashboard"
          className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/30"
        >
          <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
          Go to my dashboard
        </Link>
        <Link
          href="/"
          className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-border bg-card px-5 text-sm font-semibold text-foreground shadow-sm transition-colors hover:bg-card-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to home
        </Link>
      </div>
      <p className="mt-6 text-sm text-muted">
        Need help?{" "}
        <Link href="/contact" className="font-semibold text-primary underline-offset-4 hover:underline">
          Contact support
        </Link>
      </p>
    </div>
  );
}
