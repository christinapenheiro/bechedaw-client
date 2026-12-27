"use client";

import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Send, Star } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { ApiClientError } from "@/lib/api";
import { cn } from "@/lib/utils";
import { reviewSchema, type ReviewFormValues } from "@/schemas/reviews";
import { createReview } from "@/services/reviews";
import type { Review } from "@/types";
import { ReviewStars } from "@/components/reviews/ReviewStars";

interface ReviewFormProps {
  orderId: string;
  onSubmitted: (review: Review) => void;
}

const RATING_VALUES = [1, 2, 3, 4, 5] as const;

export function ReviewForm({ orderId, onSubmitted }: ReviewFormProps) {
  const {
    register,
    handleSubmit,
    setValue,
    control,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ReviewFormValues>({
    resolver: zodResolver(reviewSchema),
    defaultValues: { rating: 0, comment: "" },
  });

  const rating = useWatch({ control, name: "rating" });

  async function onSubmit(values: ReviewFormValues) {
    try {
      const review = await createReview({
        orderId,
        rating: values.rating,
        comment: values.comment,
      });
      toast.success("Your review has been published.");
      onSubmitted(review);
    } catch (error) {
      if (error instanceof ApiClientError) {
        if (error.code === "REVIEW_ALREADY_EXISTS") {
          setError("root", {
            message: "You have already reviewed this order.",
          });
          return;
        }
        if (error.details && error.details.length > 0) {
          let mapped = false;
          for (const detail of error.details) {
            if (detail.field === "rating" || detail.field === "comment") {
              setError(detail.field, {
                type: "server",
                message: detail.message,
              });
              mapped = true;
            }
          }
          if (mapped) return;
        }
        setError("root", { message: error.message });
        toast.error(error.message);
        return;
      }
      setError("root", {
        message: "Could not submit your review. Please try again.",
      });
      toast.error("Could not submit your review. Please try again.");
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      {errors.root?.message ? (
        <p
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-900"
        >
          {errors.root.message}
        </p>
      ) : null}

      <Field
        id="review-rating"
        label="Your rating"
        required
        error={errors.rating?.message}
        hint={rating === 0 ? "Select 1 to 5 stars." : undefined}
      >
        <div className="flex flex-wrap items-center gap-3">
          <div
            id="review-rating"
            role="radiogroup"
            aria-label="Star rating"
            className="flex items-center gap-1"
          >
            {RATING_VALUES.map((value) => {
              const active = rating >= value;
              return (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={rating === value}
                  aria-label={`${value} ${value === 1 ? "star" : "stars"}`}
                  onClick={() =>
                    setValue("rating", value, {
                      shouldValidate: true,
                      shouldDirty: true,
                    })
                  }
                  className="rounded-lg p-1 transition-colors hover:bg-card-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
                >
                  <Star
                    aria-hidden="true"
                    className={cn(
                      "h-7 w-7 transition-colors",
                      active
                        ? "fill-amber-400 text-amber-400"
                        : "text-muted/50"
                    )}
                  />
                </button>
              );
            })}
          </div>
          <ReviewStars rating={rating} className="hidden sm:inline-flex" />
        </div>
      </Field>

      <Field
        id="review-comment"
        label="Review comment"
        required
        error={errors.comment?.message}
        hint="Describe the item condition, packaging, and how the seller communicated."
      >
        <Textarea
          id="review-comment"
          rows={4}
          placeholder="Share your experience with this order…"
          invalid={Boolean(errors.comment)}
          aria-describedby={
            errors.comment ? "review-comment-error" : undefined
          }
          {...register("comment")}
        />
      </Field>

      <Button type="submit" loading={isSubmitting} disabled={isSubmitting}>
        <Send className="h-4 w-4" aria-hidden="true" />
        Submit review
      </Button>
    </form>
  );
}
