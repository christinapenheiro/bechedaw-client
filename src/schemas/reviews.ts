import { z } from "zod";

export const reviewSchema = z.object({
  rating: z
    .number()
    .int("Rating must be a whole number")
    .min(1, "Please choose a star rating")
    .max(5, "Rating must be between 1 and 5"),
  comment: z
    .string()
    .trim()
    .min(1, "Please write a review comment")
    .max(1000, "Review comment must be at most 1000 characters"),
});

export type ReviewFormValues = z.infer<typeof reviewSchema>;
