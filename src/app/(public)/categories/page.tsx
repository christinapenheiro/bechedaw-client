import type { Metadata } from "next";
import { Tag } from "lucide-react";
import { CategoriesList } from "@/components/categories/CategoriesList";

export const metadata: Metadata = {
  title: "Categories",
  description:
    "Explore pre-owned goods by category on Bechedaw.com — electronics, fashion, home goods, and more.",
};

export default function CategoriesPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
      <header className="mx-auto max-w-2xl text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <Tag className="h-7 w-7" aria-hidden="true" />
        </span>
        <p className="mt-5 text-xs font-semibold uppercase tracking-wider text-primary">
          Explore
        </p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
          Categories
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-base leading-relaxed text-stone-600">
          Find what you need by browsing our marketplace categories. Every
          listing is posted by a verified seller.
        </p>
      </header>

      <div className="mt-10">
        <CategoriesList />
      </div>
    </div>
  );
}
