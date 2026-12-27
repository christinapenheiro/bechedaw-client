"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, MessageSquareQuote } from "lucide-react";
import { ReviewForm } from "@/components/reviews/ReviewForm";
import { ReviewStars } from "@/components/reviews/ReviewStars";
import { LoadingPanel } from "@/components/ui/loading-panel";
import { formatDate } from "@/lib/utils";
import { fetchMyReviews } from "@/services/reviews";
import type { Review } from "@/types";

interface OrderReviewSectionProps {
  orderId: string;
}

/**
 * Loads the buyer's existing review for this order (if any) and otherwise
 * shows the review form. The server still enforces order completion and
 * one-review-per-order uniqueness.
 */
export function OrderReviewSection({ orderId }: OrderReviewSectionProps) {
  const [existing, setExisting] = useState<Review | null | undefined>(
    undefined
  );

  useEffect(() => {
    let cancelled = false;

    async function load(): Promise<void> {
      try {
        const page = await fetchMyReviews({ page: 1, limit: 50 });
        if (cancelled) return;
        setExisting(
          page.items.find((review) => review.orderId === orderId) ?? null
        );
      } catch {
        if (!cancelled) setExisting(null);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [orderId]);

  return (
    <section
      aria-labelledby="order-review-heading"
      className="rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-6"
    >
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-amber-50 text-amber-700">
          <MessageSquareQuote className="h-5 w-5" aria-hidden="true" />
        </span>
        <div>
          <h2
            id="order-review-heading"
            className="text-base font-bold text-foreground"
          >
            {existing ? "Your review" : "Leave a review"}
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-muted">
            {existing
              ? "Thanks for sharing your experience. This review is published on the seller's profile."
              : "Both sides confirmed delivery and the order is complete. Rate the seller and share how the order went."}
          </p>
        </div>
      </div>

      <div className="mt-5">
        {existing === undefined ? (
          <LoadingPanel label="Checking your review…" />
        ) : existing ? (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <ReviewStars rating={existing.rating} />
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                Published {formatDate(existing.createdAt)}
              </span>
            </div>
            <p className="mt-3 whitespace-pre-line break-words text-sm leading-relaxed text-foreground">
              {existing.comment}
            </p>
          </div>
        ) : (
          <ReviewForm orderId={orderId} onSubmitted={setExisting} />
        )}
      </div>
    </section>
  );
}
