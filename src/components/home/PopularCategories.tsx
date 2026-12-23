"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, RefreshCw, Tag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ApiClientError } from "@/lib/api";
import { fetchCategories } from "@/services/categories";
import type { Category } from "@/types";

const MAX_CATEGORIES = 8;

interface CategoriesError {
  token: number;
  error: ApiClientError;
}

export function PopularCategories() {
  const [categories, setCategories] = useState<Category[] | null>(null);
  const [errorState, setErrorState] = useState<CategoriesError | null>(null);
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
        setErrorState(null);
      } catch (error) {
        if (cancelled || requestId !== requestIdRef.current) return;
        setErrorState({
          token: reloadToken,
          error:
            error instanceof ApiClientError
              ? error
              : new ApiClientError(
                  500,
                  "UNKNOWN",
                  "Unable to load categories right now."
                ),
        });
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [reloadToken]);

  const currentError =
    errorState?.token === reloadToken ? errorState.error : null;
  const loading = categories === null && !currentError;
  const visibleCategories = categories?.slice(0, MAX_CATEGORIES) ?? [];

  return (
    <section
      id="categories"
      aria-labelledby="popular-categories-heading"
      className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8"
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-primary">
            <Tag className="h-3.5 w-3.5" aria-hidden="true" />
            Shop by category
          </p>
          <h2
            id="popular-categories-heading"
            className="mt-1.5 text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl"
          >
            Popular categories
          </h2>
          <p className="mt-1 text-sm text-muted">
            Explore pre-owned finds across the categories buyers visit most.
          </p>
        </div>
        <Link
          href="/categories"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20"
        >
          View all categories
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>

      {loading ? (
        <div
          role="status"
          aria-live="polite"
          aria-label="Loading popular categories"
          className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4"
        >
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="overflow-hidden rounded-3xl border border-border bg-card shadow-sm"
            >
              <div className="h-28 animate-pulse bg-card-muted" />
              <div className="space-y-2 p-4">
                <div className="h-4 w-2/3 animate-pulse rounded bg-card-muted" />
                <div className="h-3 w-full animate-pulse rounded bg-card-muted" />
                <div className="h-3 w-4/5 animate-pulse rounded bg-card-muted" />
              </div>
            </div>
          ))}
        </div>
      ) : currentError ? (
        <div className="mt-6 rounded-3xl border border-red-200 bg-red-50 p-6">
          <p className="text-sm font-semibold text-red-950">
            We couldn&apos;t load categories
          </p>
          <p className="mt-1 text-sm leading-relaxed text-red-900">
            {currentError.message}
          </p>
          <Button
            variant="outline"
            size="sm"
            className="mt-4"
            onClick={() => {
              setCategories(null);
              setErrorState(null);
              setReloadToken((token) => token + 1);
            }}
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Try again
          </Button>
        </div>
      ) : visibleCategories.length === 0 ? (
        <div className="mt-6 rounded-3xl border border-dashed border-border bg-card/70 p-8 text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Tag className="h-7 w-7" aria-hidden="true" />
          </span>
          <p className="mt-4 text-base font-bold text-foreground">
            No categories to browse yet
          </p>
          <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-muted">
            Our moderation team is preparing marketplace categories. In the
            meantime, you can still explore every approved listing.
          </p>
          <Link
            href="/browse"
            className="mt-5 inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/30"
          >
            Browse listings
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      ) : (
        <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {visibleCategories.map((category) => (
            <li key={category.id}>
              <article className="group relative flex h-full flex-col overflow-hidden rounded-3xl border border-border bg-card shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md">
                <div
                  role="img"
                  aria-label={`${category.name} cover image`}
                  className="flex h-28 items-center justify-center bg-primary/10 bg-cover bg-center text-primary transition-transform duration-300 group-hover:scale-[1.03]"
                  style={
                    category.image
                      ? {
                          backgroundImage: `url("${category.image.replace(/"/g, "%22")}")`,
                        }
                      : undefined
                  }
                >
                  {!category.image ? (
                    <Tag className="h-9 w-9" aria-hidden="true" />
                  ) : null}
                </div>
                <div className="flex flex-1 flex-col p-4">
                  <h3 className="text-sm font-bold text-foreground">
                    <Link
                      href={`/browse?category=${encodeURIComponent(category.slug)}`}
                      className="rounded-sm after:absolute after:inset-0 after:rounded-3xl after:content-[''] group-hover:text-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
                    >
                      {category.name}
                    </Link>
                  </h3>
                  {category.description ? (
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted">
                      {category.description}
                    </p>
                  ) : null}
                  <span className="mt-auto inline-flex items-center gap-1 pt-3 text-xs font-semibold text-primary">
                    Browse {category.name}
                    <ArrowRight
                      className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </span>
                </div>
              </article>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
