import type { ReactNode } from "react";
import Link from "next/link";
import { Logo } from "@/components/ui/logo";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-[radial-gradient(circle_at_top,_#ccfbf1_0%,_#faf9f6_45%)]">
      <header className="px-4 py-5 sm:px-6">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <Logo showTagline />
          <Link
            href="/"
            className="text-sm font-medium text-stone-600 transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25 rounded-lg px-2 py-1"
          >
            ← Back to home
          </Link>
        </div>
      </header>
      <main className="flex flex-1 items-start justify-center px-4 pb-14 pt-4 sm:px-6 sm:pt-8">
        <div className="w-full max-w-md">{children}</div>
      </main>
      <footer className="px-4 py-6 text-center text-xs text-muted">
        © 2026 Bechedaw.com · Community marketplace for pre-owned goods
      </footer>
    </div>
  );
}
