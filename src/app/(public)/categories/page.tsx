import type { Metadata } from "next";
import Link from "next/link";
import { Compass, Tag } from "lucide-react";

export const metadata: Metadata = {
  title: "Categories",
  description:
    "Explore pre-owned goods by category on Bechedaw.com. Category browsing is coming soon.",
};

export default function CategoriesPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6 lg:px-8 lg:py-24">
      <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 text-primary">
        <Tag className="h-8 w-8" aria-hidden="true" />
      </span>
      <p className="mt-6 text-xs font-semibold uppercase tracking-wider text-primary">
        Explore
      </p>
      <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
        Categories
      </h1>
      <p className="mx-auto mt-3 max-w-xl text-base leading-relaxed text-stone-600">
        Category browsing will go live together with the marketplace catalogue
        in the upcoming milestones. Check back soon to explore electronics,
        fashion, home goods, and more.
      </p>
      <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
        <Link
          href="/"
          className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/30"
        >
          <Compass className="h-4 w-4" aria-hidden="true" />
          Back to home
        </Link>
      </div>
    </div>
  );
}
