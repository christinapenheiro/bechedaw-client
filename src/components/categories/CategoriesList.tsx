"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, RefreshCw, Tag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LoadingPanel } from "@/components/ui/loading-panel";
import { ApiClientError } from "@/lib/api";
import { fetchCategories } from "@/services/categories";
import type { Category } from "@/types";

export function CategoriesList() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiClientError | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const requestIdRef = useRef(0);

  useEffect(() => {
    const requestId = ++requestIdRef.current;
    let cancelled = false;

    async function load(): Promise<void> {
      try {
        const result = await fetchCategories(false);
        if (cancelled || requestId !== requestIdRef.current) return;
        setCategories(result);
        setError(null);
      } catch (err) {
        if (cancelled || requestId !== requestIdRef.current) return;
        setError(
          err instanceof ApiClientError
            ? err
            : new ApiClientError(500, "UNKNOWN", "Unable to load categories.")
        );
      } finally {
        if (!cancelled && requestId === requestIdRef.current) setLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [reloadToken]);

  function retry() {
    setLoading(true);
    setReloadToken((token) => token + 1);
  }

  if (loading && categories.length === 0) {
    return <LoadingPanel label="Loading categories…" withSkeleton />;
  }

  if (error) {
    return (
      <div className="rounded-3xl border border-red-200 bg-red-50 p-6 text-center sm:p-8">
        <h2 className="text-lg font-bold text-red-950">
          We couldn&apos;t load categories
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-red-900">
          {error.message}
        </p>
        <Button variant="outline" className="mt-5" onClick={retry}>
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          Try again
        </Button>
      </div>
    );
  }

  if (categories.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-border bg-card/70 p-8 text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <Tag className="h-7 w-7" aria-hidden="true" />
        </span>
        <h2 className="mt-4 text-lg font-bold text-foreground">
          No categories yet
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">
          Our team is setting up the marketplace categories. Check back soon to
          explore electronics, fashion, home goods, and more.
        </p>
        <Link
          href="/"
          className="mt-5 inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/30"
        >
          Back to home
        </Link>
      </div>
    );
  }

  return (
    <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {categories.map((category) => (
        <li
          key={category.id}
          className="group overflow-hidden rounded-3xl border border-border bg-card shadow-sm transition-shadow hover:shadow-md"
        >
          <div
            role="img"
            aria-label={`${category.name} cover image`}
            className="flex h-36 items-center justify-center bg-primary/10 bg-cover bg-center text-primary"
            style={
              category.image
                ? { backgroundImage: `url("${category.image.replace(/"/g, "%22")}")` }
                : undefined
            }
          >
            {!category.image ? (
              <Tag className="h-10 w-10" aria-hidden="true" />
            ) : null}
          </div>
          <div className="p-5">
            <h2 className="text-base font-bold text-foreground">{category.name}</h2>
            <p className="mt-1.5 line-clamp-3 text-sm leading-relaxed text-muted">
              {category.description}
            </p>
            <Link
              href={`/browse?category=${encodeURIComponent(category.slug)}`}
              className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20"
            >
              Browse {category.name}
              <ArrowRight
                className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
          </div>
        </li>
      ))}
    </ul>
  );
}
