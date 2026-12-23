"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, MessageSquareQuote, Quote, RefreshCw, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ApiClientError } from "@/lib/api";
import { formatDate } from "@/lib/utils";
import { fetchTestimonials } from "@/services/reviews";
import type { Review } from "@/types";

interface TestimonialsError {
  token: number;
  error: ApiClientError;
}

export function Testimonials() {
  const [reviews, setReviews] = useState<Review[] | null>(null);
  const [errorState, setErrorState] = useState<TestimonialsError | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const requestIdRef = useRef(0);

  useEffect(() => {
    const requestId = ++requestIdRef.current;
    let cancelled = false;

    async function load(): Promise<void> {
      try {
        const result = await fetchTestimonials(6);
        if (cancelled || requestId !== requestIdRef.current) return;
        setReviews(result);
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
                  "Unable to load customer testimonials right now."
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
  const loading = reviews === null && !currentError;
  const visibleReviews = reviews ?? [];

  return (
    <section
      id="testimonials"
      aria-labelledby="testimonials-heading"
      className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8"
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-primary">
            <MessageSquareQuote className="h-3.5 w-3.5" aria-hidden="true" />
            Community voices
          </p>
          <h2
            id="testimonials-heading"
            className="mt-1.5 text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl"
          >
            What buyers are saying
          </h2>
          <p className="mt-1 text-sm text-muted">
            Recent 4 and 5 star reviews from completed Bechedaw.com orders.
          </p>
        </div>
        <Link
          href="/browse"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20"
        >
          Find your next find
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>

      {loading ? (
        <div
          role="status"
          aria-live="polite"
          aria-label="Loading customer testimonials"
          className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3"
        >
          {Array.from({ length: 3 }).map((_, index) => (
            <div
              key={index}
              className="space-y-4 rounded-3xl border border-border bg-card p-6 shadow-sm"
            >
              <div className="h-5 w-24 animate-pulse rounded bg-card-muted" />
              <div className="space-y-2">
                <div className="h-3.5 w-full animate-pulse rounded bg-card-muted" />
                <div className="h-3.5 w-11/12 animate-pulse rounded bg-card-muted" />
                <div className="h-3.5 w-2/3 animate-pulse rounded bg-card-muted" />
              </div>
              <div className="h-3 w-28 animate-pulse rounded bg-card-muted" />
            </div>
          ))}
        </div>
      ) : currentError ? (
        <div className="mt-6 rounded-3xl border border-red-200 bg-red-50 p-6">
          <p className="text-sm font-semibold text-red-950">
            We couldn&apos;t load customer testimonials
          </p>
          <p className="mt-1 text-sm leading-relaxed text-red-900">
            {currentError.message}
          </p>
          <Button
            variant="outline"
            size="sm"
            className="mt-4"
            onClick={() => {
              setReviews(null);
              setErrorState(null);
              setReloadToken((token) => token + 1);
            }}
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Try again
          </Button>
        </div>
      ) : visibleReviews.length === 0 ? (
        <div className="mt-6 rounded-3xl border border-dashed border-border bg-card/70 p-8 text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Quote className="h-7 w-7" aria-hidden="true" />
          </span>
          <p className="mt-4 text-base font-bold text-foreground">
            No customer reviews yet
          </p>
          <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-muted">
            Top-rated feedback from completed orders will appear here. Be one of
            the first to shop pre-owned goods safely on Bechedaw.com.
          </p>
        </div>
      ) : (
        <ul className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {visibleReviews.map((review) => {
            const rating = Math.min(Math.max(Math.round(review.rating), 1), 5);
            return (
              <li key={review.id} className="h-full">
                <figure className="relative flex h-full flex-col rounded-3xl border border-border bg-card p-6 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md">
                  <Quote
                    className="absolute right-5 top-5 h-7 w-7 text-primary/10"
                    aria-hidden="true"
                  />
                  <div
                    className="flex items-center gap-0.5 text-amber-500"
                    aria-label={`${rating} out of 5 stars`}
                  >
                    {Array.from({ length: 5 }).map((_, index) => (
                      <Star
                        key={index}
                        className={
                          index < rating
                            ? "h-4 w-4 fill-current"
                            : "h-4 w-4 text-stone-300"
                        }
                        aria-hidden="true"
                      />
                    ))}
                  </div>
                  <blockquote className="mt-4 flex-1 text-sm leading-relaxed text-stone-700">
                    &ldquo;{review.comment}&rdquo;
                  </blockquote>
                  <figcaption className="mt-5 flex items-center justify-between gap-3 border-t border-border pt-4 text-xs">
                    <span className="font-semibold text-foreground">
                      Verified buyer
                    </span>
                    <time
                      dateTime={review.createdAt}
                      className="text-muted"
                    >
                      {formatDate(review.createdAt)}
                    </time>
                  </figcaption>
                </figure>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
