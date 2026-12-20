import { apiFetch } from "@/lib/api";
import type {
  PaginationMeta,
  UserProfile,
  WishlistListing,
} from "@/types";

export interface UpdateProfilePayload {
  name?: string;
  phone?: string;
  address?: string;
  profileImage?: string;
  businessName?: string;
  businessDescription?: string;
}

export async function fetchMyProfile(): Promise<UserProfile> {
  const response = await apiFetch<UserProfile>("/api/v1/users/me");
  return response.data;
}

export async function updateMyProfile(
  payload: UpdateProfilePayload
): Promise<UserProfile> {
  const response = await apiFetch<UserProfile>("/api/v1/users/me", {
    method: "PATCH",
    body: payload,
  });
  return response.data;
}

export interface WishlistQuery {
  page?: number;
  limit?: number;
}

export async function fetchMyWishlist(query: WishlistQuery = {}) {
  const params = new URLSearchParams();
  if (query.page !== undefined) params.set("page", String(query.page));
  if (query.limit !== undefined) params.set("limit", String(query.limit));
  const qs = params.toString();
  return apiFetch<WishlistListing[], PaginationMeta>(
    `/api/v1/users/me/wishlist${qs ? `?${qs}` : ""}`
  );
}

export async function addWishlistItem(
  listingId: string
): Promise<{ wishlistCount: number }> {
  const response = await apiFetch<{ wishlistCount: number }>(
    `/api/v1/users/me/wishlist/${encodeURIComponent(listingId)}`,
    { method: "POST" }
  );
  return response.data;
}

export async function removeWishlistItem(
  listingId: string
): Promise<{ wishlistCount: number }> {
  const response = await apiFetch<{ wishlistCount: number }>(
    `/api/v1/users/me/wishlist/${encodeURIComponent(listingId)}`,
    { method: "DELETE" }
  );
  return response.data;
}
