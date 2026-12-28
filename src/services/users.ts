import { apiFetch } from "@/lib/api";
import type {
  AdminUser,
  AdminUserDetail,
  PaginationMeta,
  SellerApplication,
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

export interface AdminUsersQuery {
  search?: string;
  isBanned?: boolean;
  page?: number;
  limit?: number;
}

export interface AdminUsersPage {
  items: AdminUser[];
  meta: PaginationMeta;
}

export async function fetchAdminUsers(
  query: AdminUsersQuery = {}
): Promise<AdminUsersPage> {
  const params = new URLSearchParams();
  if (query.search?.trim()) params.set("search", query.search.trim());
  if (query.isBanned !== undefined) {
    params.set("isBanned", query.isBanned ? "true" : "false");
  }
  if (query.page !== undefined) params.set("page", String(query.page));
  if (query.limit !== undefined) params.set("limit", String(query.limit));
  const qs = params.toString();

  const response = await apiFetch<AdminUser[], PaginationMeta>(
    `/api/v1/admin/users${qs ? `?${qs}` : ""}`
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

export async function fetchAdminUserDetail(id: string): Promise<AdminUserDetail> {
  const response = await apiFetch<AdminUserDetail>(
    `/api/v1/admin/users/${encodeURIComponent(id)}`
  );
  return response.data;
}

export interface BanUserPayload {
  isBanned: boolean;
  reason?: string;
}

export async function setUserBanned(
  id: string,
  payload: BanUserPayload
): Promise<{ _id: string; isBanned: boolean }> {
  const body: BanUserPayload = { isBanned: payload.isBanned };
  const reason = payload.reason?.trim();
  if (reason) body.reason = reason;

  const response = await apiFetch<{ _id: string; isBanned: boolean }>(
    `/api/v1/admin/users/${encodeURIComponent(id)}/ban`,
    { method: "PATCH", body }
  );
  return response.data;
}

export interface PromoteSellerPayload {
  businessName?: string;
  businessDescription?: string;
}

export async function promoteUserToSeller(
  id: string,
  payload: PromoteSellerPayload = {}
): Promise<{ user: AdminUser; application: SellerApplication }> {
  const body: PromoteSellerPayload = {};
  const businessName = payload.businessName?.trim();
  const businessDescription = payload.businessDescription?.trim();
  if (businessName) body.businessName = businessName;
  if (businessDescription) body.businessDescription = businessDescription;

  const response = await apiFetch<{
    user: AdminUser;
    application: SellerApplication;
  }>(`/api/v1/admin/users/${encodeURIComponent(id)}/promote-seller`, {
    method: "POST",
    body,
  });
  return response.data;
}
