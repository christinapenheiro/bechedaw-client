"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  CircleAlert,
  Compass,
  RefreshCw,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import { ListingCard } from "@/components/listings/ListingCard";
import { Button } from "@/components/ui/button";
import { ApiClientError } from "@/lib/api";
import { cn } from "@/lib/utils";
import {
  LISTING_CONDITIONS,
  LISTING_CONDITION_LABELS,
} from "@/schemas/listing";
import { fetchCategories } from "@/services/categories";
import { fetchListings } from "@/services/listings";
import type {
  Category,
  ListingCardData,
  ListingCondition,
  ListingSort,
  PaginationMeta,
} from "@/types";

const PAGE_LIMIT = 12;

const SORT_OPTIONS: { value: ListingSort; label: string }[] = [
  { value: "newest", label: "Newest first" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
  { value: "popular", label: "Most viewed" },
];

interface BrowseFilters {
  q: string;
  category: string;
  minPrice: string;
  maxPrice: string;
  condition: "" | ListingCondition;
  city: string;
  sort: ListingSort;
  page: number;
}

function isListingCondition(value: string): value is ListingCondition {
  return (LISTING_CONDITIONS as readonly string[]).includes(value);
}

function isListingSort(value: string): value is ListingSort {
  return value === "newest" || value === "price_asc" || value === "price_desc" || value === "popular";
}

function parseFilters(searchParams: URLSearchParams): BrowseFilters {
  const conditionParam = searchParams.get("condition") ?? "";
  const sortParam = searchParams.get("sort") ?? "newest";
  const pageParam = Number.parseInt(searchParams.get("page") ?? "1", 10);

  return {
    q: searchParams.get("q")?.trim() ?? "",
    category: searchParams.get("category")?.trim() ?? "",
    minPrice: searchParams.get("minPrice")?.trim() ?? "",
    maxPrice: searchParams.get("maxPrice")?.trim() ?? "",
    condition: isListingCondition(conditionParam) ? conditionParam : "",
    city: searchParams.get("city")?.trim() ?? "",
    sort: isListingSort(sortParam) ? sortParam : "newest",
    page: Number.isFinite(pageParam) && pageParam >= 1 ? pageParam : 1,
  };
}

function parseOptionalAmount(value: string): number | undefined | null {
  if (value.length === 0) return undefined;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) return null;
  return parsed;
}

function hasActiveFilters(filters: BrowseFilters): boolean {
  return Boolean(
    filters.q ||
      filters.category ||
      filters.minPrice ||
      filters.maxPrice ||
      filters.condition ||
      filters.city ||
      filters.sort !== "newest" ||
      filters.page > 1
  );
}

interface ListingsResult {
  key: string;
  items: ListingCardData[];
  meta: PaginationMeta;
}

interface ListingsError {
  key: string;
  error: ApiClientError;
}

export function BrowseListings() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const paramsKey = searchParams.toString();
  const filters = useMemo(
    () => parseFilters(new URLSearchParams(paramsKey)),
    [paramsKey]
  );
  const currentKey = `${paramsKey}`;

  const [categories, setCategories] = useState<Category[]>([]);
  const [result, setResult] = useState<ListingsResult | null>(null);
  const [errorState, setErrorState] = useState<ListingsError | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const [formError, setFormError] = useState<string | null>(null);

  const requestIdRef = useRef(0);

  const minPrice = parseOptionalAmount(filters.minPrice);
  const maxPrice = parseOptionalAmount(filters.maxPrice);

  useEffect(() => {
    let cancelled = false;

    async function loadCategories(): Promise<void> {
      try {
        const list = await fetchCategories(false);
        if (cancelled) return;
        setCategories(list);
      } catch {
        if (cancelled) return;
        // Category options simply stay empty; browsing still works.
      }
    }

    void loadCategories();
    return () => {
      cancelled = true;
    };
  }, []);

  const effectiveKey = `${currentKey}|${reloadToken}`;

  useEffect(() => {
    const requestId = ++requestIdRef.current;
    const key = `${paramsKey}|${reloadToken}`;
    let cancelled = false;

    async function load(): Promise<void> {
      try {
        const resultPage = await fetchListings({
          q: filters.q || undefined,
          category: filters.category || undefined,
          minPrice: typeof minPrice === "number" ? minPrice : undefined,
          maxPrice: typeof maxPrice === "number" ? maxPrice : undefined,
          condition: filters.condition || undefined,
          city: filters.city || undefined,
          sort: filters.sort,
          page: filters.page,
          limit: PAGE_LIMIT,
        });
        if (cancelled || requestId !== requestIdRef.current) return;
        setResult({
          key,
          items: resultPage.items,
          meta: resultPage.meta,
        });
        setErrorState(null);
      } catch (err) {
        if (cancelled || requestId !== requestIdRef.current) return;
        setErrorState({
          key,
          error:
            err instanceof ApiClientError
              ? err
              : new ApiClientError(
                  500,
                  "UNKNOWN",
                  "Unable to load listings right now."
                ),
        });
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [
    paramsKey,
    reloadToken,
    filters.q,
    filters.category,
    filters.condition,
    filters.city,
    filters.sort,
    filters.page,
    minPrice,
    maxPrice,
  ]);

  const currentResult = result?.key === effectiveKey ? result : null;
  const currentError =
    errorState?.key === effectiveKey ? errorState.error : null;
  const loading = !currentResult && !currentError;

  function retry() {
    setReloadToken((token) => token + 1);
  }

  function navigateWithParams(params: URLSearchParams) {
    const qs = params.toString();
    router.push(qs ? `/browse?${qs}` : "/browse");
  }

  function handleFilterSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    const formData = new FormData(event.currentTarget);
    const getString = (name: string) => String(formData.get(name) ?? "").trim();

    const minRaw = getString("minPrice");
    const maxRaw = getString("maxPrice");
    const parsedMin = parseOptionalAmount(minRaw);
    const parsedMax = parseOptionalAmount(maxRaw);

    if (parsedMin === null) {
      setFormError("Minimum price must be a valid non-negative number.");
      return;
    }
    if (parsedMax === null) {
      setFormError("Maximum price must be a valid non-negative number.");
      return;
    }
    if (
      typeof parsedMin === "number" &&
      typeof parsedMax === "number" &&
      parsedMin > parsedMax
    ) {
      setFormError("Minimum price cannot be greater than maximum price.");
      return;
    }

    const params = new URLSearchParams();
    const q = getString("q");
    const category = getString("category");
    const condition = getString("condition");
    const city = getString("city");

    if (q) params.set("q", q);
    if (category) params.set("category", category);
    if (typeof parsedMin === "number") params.set("minPrice", String(parsedMin));
    if (typeof parsedMax === "number") params.set("maxPrice", String(parsedMax));
    if (condition && isListingCondition(condition)) {
      params.set("condition", condition);
    }
    if (city) params.set("city", city);
    if (filters.sort !== "newest") params.set("sort", filters.sort);
    navigateWithParams(params);
  }

  function handleSortChange(nextSort: ListingSort) {
    const params = new URLSearchParams(paramsKey);
    if (nextSort === "newest") {
      params.delete("sort");
    } else {
      params.set("sort", nextSort);
    }
    params.delete("page");
    navigateWithParams(params);
  }

  function goToPage(nextPage: number) {
    const params = new URLSearchParams(paramsKey);
    if (nextPage <= 1) {
      params.delete("page");
    } else {
      params.set("page", String(nextPage));
    }
    navigateWithParams(params);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  function clearFilters() {
    setFormError(null);
    router.push("/browse");
  }

  return (
    <div>
      <form
        key={paramsKey}
        onSubmit={handleFilterSubmit}
        noValidate
        className="rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-6"
      >
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 text-primary" aria-hidden="true" />
          <h2 className="text-sm font-bold uppercase tracking-wider text-foreground">
            Search &amp; filters
          </h2>
        </div>

        {formError ? (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-800"
          >
            <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{formError}</span>
          </div>
        ) : null}

        <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1.5 lg:col-span-2">
            <label
              htmlFor="browse-q"
              className="block text-xs font-semibold uppercase tracking-wider text-muted"
            >
              Keyword
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                aria-hidden="true"
              />
              <input
                id="browse-q"
                name="q"
                type="search"
                defaultValue={filters.q}
                placeholder="Search titles and descriptions…"
                className="h-11 w-full rounded-xl border border-border bg-card pl-9 pr-3 text-sm text-foreground shadow-sm placeholder:text-muted/70 focus-visible:border-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/15"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="browse-category"
              className="block text-xs font-semibold uppercase tracking-wider text-muted"
            >
              Category
            </label>
            <select
              id="browse-category"
              name="category"
              defaultValue={filters.category}
              className="h-11 w-full rounded-xl border border-border bg-card px-3 text-sm text-foreground shadow-sm focus-visible:border-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/15"
            >
              <option value="">All categories</option>
              {filters.category &&
              !categories.some((category) => category.slug === filters.category) ? (
                <option value={filters.category}>{filters.category}</option>
              ) : null}
              {categories.map((category) => (
                <option key={category.id} value={category.slug}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="browse-condition"
              className="block text-xs font-semibold uppercase tracking-wider text-muted"
            >
              Condition
            </label>
            <select
              id="browse-condition"
              name="condition"
              defaultValue={filters.condition}
              className="h-11 w-full rounded-xl border border-border bg-card px-3 text-sm text-foreground shadow-sm focus-visible:border-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/15"
            >
              <option value="">Any condition</option>
              {LISTING_CONDITIONS.map((condition) => (
                <option key={condition} value={condition}>
                  {LISTING_CONDITION_LABELS[condition]}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="browse-min-price"
              className="block text-xs font-semibold uppercase tracking-wider text-muted"
            >
              Min price (BDT)
            </label>
            <input
              id="browse-min-price"
              name="minPrice"
              type="number"
              min="0"
              step="1"
              inputMode="numeric"
              defaultValue={filters.minPrice}
              placeholder="0"
              className="h-11 w-full rounded-xl border border-border bg-card px-3.5 text-sm text-foreground shadow-sm placeholder:text-muted/70 focus-visible:border-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/15"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="browse-max-price"
              className="block text-xs font-semibold uppercase tracking-wider text-muted"
            >
              Max price (BDT)
            </label>
            <input
              id="browse-max-price"
              name="maxPrice"
              type="number"
              min="0"
              step="1"
              inputMode="numeric"
              defaultValue={filters.maxPrice}
              placeholder="Any"
              className="h-11 w-full rounded-xl border border-border bg-card px-3.5 text-sm text-foreground shadow-sm placeholder:text-muted/70 focus-visible:border-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/15"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="browse-city"
              className="block text-xs font-semibold uppercase tracking-wider text-muted"
            >
              City
            </label>
            <input
              id="browse-city"
              name="city"
              type="text"
              defaultValue={filters.city}
              placeholder="e.g. Dhaka"
              className="h-11 w-full rounded-xl border border-border bg-card px-3.5 text-sm text-foreground shadow-sm placeholder:text-muted/70 focus-visible:border-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/15"
            />
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-2">
          <Button type="submit">
            <Search className="h-4 w-4" aria-hidden="true" />
            Apply filters
          </Button>
          {hasActiveFilters(filters) ? (
            <Button type="button" variant="outline" onClick={clearFilters}>
              Clear filters
            </Button>
          ) : null}
        </div>
      </form>

      <div className="mt-7 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted" aria-live="polite">
          {currentResult
            ? `${currentResult.meta.total} ${currentResult.meta.total === 1 ? "listing" : "listings"} found`
            : loading
              ? "Loading listings…"
              : "Listings unavailable"}
        </p>
        <label className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted">
          Sort by
          <select
            value={filters.sort}
            onChange={(event) =>
              handleSortChange(event.target.value as ListingSort)
            }
            className="h-10 rounded-xl border border-border bg-card px-3 text-sm font-medium normal-case tracking-normal text-foreground focus-visible:border-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/15"
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {loading ? (
        <div
          className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
          aria-label="Loading listings"
        >
          {Array.from({ length: 8 }).map((_, index) => (
            <div
              key={index}
              className="overflow-hidden rounded-3xl border border-border bg-card shadow-sm"
            >
              <div className="aspect-[4/3] animate-pulse bg-card-muted" />
              <div className="space-y-2 p-4">
                <div className="h-4 w-3/4 animate-pulse rounded bg-card-muted" />
                <div className="h-5 w-1/2 animate-pulse rounded bg-card-muted" />
                <div className="h-3 w-2/3 animate-pulse rounded bg-card-muted" />
              </div>
            </div>
          ))}
        </div>
      ) : currentError ? (
        <section className="mt-5 rounded-3xl border border-red-200 bg-red-50 p-6 sm:p-8">
          <h2 className="text-lg font-bold text-red-950">
            We couldn&apos;t load listings
          </h2>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-red-900">
            {currentError.message}
          </p>
          <Button variant="outline" className="mt-5" onClick={retry}>
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Try again
          </Button>
        </section>
      ) : currentResult && currentResult.items.length === 0 ? (
        <section className="mt-5 rounded-3xl border border-dashed border-border bg-card/70 p-8 text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Compass className="h-7 w-7" aria-hidden="true" />
          </span>
          <h2 className="mt-4 text-lg font-bold text-foreground">
            No listings found
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">
            {hasActiveFilters(filters)
              ? "No approved listings match your search and filters. Try adjusting them or clearing filters."
              : "No approved listings are live right now. Check back soon — new items appear as soon as they pass moderation."}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            {hasActiveFilters(filters) ? (
              <Button variant="outline" onClick={clearFilters}>
                Clear filters
              </Button>
            ) : null}
            <Link
              href="/register?role=seller"
              className="inline-flex h-10 items-center justify-center rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/30"
            >
              Start selling
            </Link>
          </div>
        </section>
      ) : currentResult ? (
        <>
          <ul className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {currentResult.items.map((listing) => (
              <li key={listing.id}>
                <ListingCard listing={listing} />
              </li>
            ))}
          </ul>

          {currentResult.meta.totalPages > 1 ? (
            <nav
              aria-label="Listing pagination"
              className="mt-7 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-3 text-sm"
            >
              <p className="text-muted">
                Page {currentResult.meta.page} of {currentResult.meta.totalPages}{" "}
                · {currentResult.meta.total}{" "}
                {currentResult.meta.total === 1 ? "listing" : "listings"}
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={currentResult.meta.page <= 1}
                  onClick={() => goToPage(currentResult.meta.page - 1)}
                >
                  Previous
                </Button>
                {Array.from(
                  { length: currentResult.meta.totalPages },
                  (_, index) => index + 1
                )
                  .filter(
                    (pageNumber) =>
                      pageNumber === 1 ||
                      pageNumber === currentResult.meta.totalPages ||
                      Math.abs(pageNumber - currentResult.meta.page) <= 1
                  )
                  .map((pageNumber, index, pages) => {
                    const previous = pages[index - 1];
                    const gap = previous !== undefined && pageNumber - previous > 1;
                    return (
                      <span key={pageNumber} className="flex items-center gap-2">
                        {gap ? <span className="px-1 text-muted">…</span> : null}
                        <button
                          type="button"
                          onClick={() => goToPage(pageNumber)}
                          aria-current={
                            pageNumber === currentResult.meta.page
                              ? "page"
                              : undefined
                          }
                          className={cn(
                            "h-9 min-w-9 rounded-xl border px-3 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25",
                            pageNumber === currentResult.meta.page
                              ? "border-primary bg-primary text-primary-foreground"
                              : "border-border bg-card text-foreground hover:bg-card-muted"
                          )}
                        >
                          {pageNumber}
                        </button>
                      </span>
                    );
                  })}
                <Button
                  variant="outline"
                  size="sm"
                  disabled={
                    currentResult.meta.page >= currentResult.meta.totalPages
                  }
                  onClick={() => goToPage(currentResult.meta.page + 1)}
                >
                  Next
                </Button>
              </div>
            </nav>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
