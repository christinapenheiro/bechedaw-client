import { apiFetch } from "@/lib/api";
import type { Review } from "@/types";

export async function fetchTestimonials(limit = 6): Promise<Review[]> {
  const params = new URLSearchParams();
  params.set("limit", String(limit));
  const response = await apiFetch<Review[]>(
    `/api/v1/reviews/testimonials?${params.toString()}`,
    { authenticated: false }
  );
  return response.data;
}
