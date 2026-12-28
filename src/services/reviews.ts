import { apiFetch } from "@/lib/api";
import type { PaginationMeta, Review } from "@/types";

export interface ReviewsPage {
  items: Review[];
  meta: PaginationMeta;
}

export interface MyReviewsQuery {
  page?: number;
  limit?: number;
}

export interface CreateReviewPayload {
  orderId: string;
  rating: number;
  comment: string;
}

export async function fetchTestimonials(limit = 6): Promise<Review[]> {
  const params = new URLSearchParams();
  params.set("limit", String(limit));
  const response = await apiFetch<Review[]>(
    `/api/v1/reviews/testimonials?${params.toString()}`,
    { authenticated: false }
  );
  return response.data;
}

export async function createReview(
  payload: CreateReviewPayload
): Promise<Review> {
  const response = await apiFetch<Review>("/api/v1/reviews", {
    method: "POST",
    body: {
      orderId: payload.orderId,
      rating: payload.rating,
      comment: payload.comment.trim(),
    },
  });
  return response.data;
}

export async function fetchMyReviews(
  query: MyReviewsQuery = {}
): Promise<ReviewsPage> {
  const params = new URLSearchParams();
  if (query.page !== undefined) params.set("page", String(query.page));
  if (query.limit !== undefined) params.set("limit", String(query.limit));

  const qs = params.toString();
  const response = await apiFetch<Review[], PaginationMeta>(
    `/api/v1/reviews/my-reviews${qs ? `?${qs}` : ""}`
  );
  const items = response.data;
  return {
    items,
    meta:
      response.meta ?? {
        page: query.page ?? 1,
        limit: query.limit ?? 20,
        total: items.length,
        totalPages: items.length > 0 ? 1 : 0,
      },
  };
}

export interface AdminReviewsQuery {
  sellerId?: string;
  rating?: number;
  page?: number;
  limit?: number;
}

export async function fetchAdminReviews(
  query: AdminReviewsQuery = {}
): Promise<ReviewsPage> {
  const params = new URLSearchParams();
  if (query.sellerId?.trim()) params.set("sellerId", query.sellerId.trim());
  if (query.rating !== undefined) params.set("rating", String(query.rating));
  if (query.page !== undefined) params.set("page", String(query.page));
  if (query.limit !== undefined) params.set("limit", String(query.limit));
  const qs = params.toString();

  const response = await apiFetch<Review[], PaginationMeta>(
    `/api/v1/admin/reviews${qs ? `?${qs}` : ""}`
  );
  const items = response.data;
  return {
    items,
    meta:
      response.meta ?? {
        page: query.page ?? 1,
        limit: query.limit ?? 20,
        total: items.length,
        totalPages: items.length > 0 ? 1 : 0,
      },
  };
}

export async function deleteAdminReview(
  id: string
): Promise<{ deletedId: string }> {
  const response = await apiFetch<{ deletedId: string }>(
    `/api/v1/admin/reviews/${encodeURIComponent(id)}`,
    { method: "DELETE" }
  );
  return response.data;
}
