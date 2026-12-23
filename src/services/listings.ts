import { apiFetch } from "@/lib/api";
import { getViewSessionId } from "@/lib/view-session";
import type {
  AdminListing,
  ListingApprovalStatus,
  ListingCardData,
  ListingCondition,
  ListingDetail,
  ListingPayload,
  ListingSort,
  ListingStatus,
  PaginationMeta,
  SellerListing,
} from "@/types";

export interface PublicListingsQuery {
  q?: string;
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  condition?: ListingCondition;
  city?: string;
  sort?: ListingSort;
  page?: number;
  limit?: number;
}

export interface ListingsPage<T> {
  items: T[];
  meta: PaginationMeta;
}

function appendNumber(
  params: URLSearchParams,
  key: string,
  value: number | undefined
): void {
  if (value !== undefined && Number.isFinite(value)) {
    params.set(key, String(value));
  }
}

function buildQuery(params: URLSearchParams): string {
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

export async function fetchListings(
  query: PublicListingsQuery = {}
): Promise<ListingsPage<ListingCardData>> {
  const params = new URLSearchParams();
  if (query.q) params.set("q", query.q);
  if (query.category) params.set("category", query.category);
  appendNumber(params, "minPrice", query.minPrice);
  appendNumber(params, "maxPrice", query.maxPrice);
  if (query.condition) params.set("condition", query.condition);
  if (query.city) params.set("city", query.city);
  if (query.sort) params.set("sort", query.sort);
  if (query.page !== undefined) params.set("page", String(query.page));
  if (query.limit !== undefined) params.set("limit", String(query.limit));

  const response = await apiFetch<ListingCardData[], PaginationMeta>(
    `/api/v1/listings${buildQuery(params)}`,
    { authenticated: false }
  );
  const items = response.data;
  return {
    items,
    meta:
      response.meta ?? {
        page: query.page ?? 1,
        limit: query.limit ?? 12,
        total: items.length,
        totalPages: items.length > 0 ? 1 : 0,
      },
  };
}

export async function fetchFeaturedListings(limit = 8): Promise<ListingCardData[]> {
  const params = new URLSearchParams();
  params.set("limit", String(limit));
  const response = await apiFetch<ListingCardData[]>(
    `/api/v1/listings/featured${buildQuery(params)}`,
    { authenticated: false }
  );
  return response.data;
}

export async function fetchListingDetail(id: string): Promise<ListingDetail> {
  const response = await apiFetch<ListingDetail>(
    `/api/v1/listings/${encodeURIComponent(id)}`,
    { optionalAuth: true }
  );
  return response.data;
}

export async function recordListingView(id: string): Promise<{ views: number }> {
  const headers = new Headers();
  const sessionId = getViewSessionId();
  if (sessionId) headers.set("X-View-Session", sessionId);
  const response = await apiFetch<{ views: number }>(
    `/api/v1/listings/${encodeURIComponent(id)}/view`,
    { method: "POST", headers, optionalAuth: true }
  );
  return response.data;
}

export interface SellerListingsQuery {
  approvalStatus?: ListingApprovalStatus;
  status?: ListingStatus;
  page?: number;
  limit?: number;
}

export async function fetchSellerListings(
  query: SellerListingsQuery = {}
): Promise<ListingsPage<SellerListing>> {
  const params = new URLSearchParams();
  if (query.approvalStatus) params.set("approvalStatus", query.approvalStatus);
  if (query.status) params.set("status", query.status);
  if (query.page !== undefined) params.set("page", String(query.page));
  if (query.limit !== undefined) params.set("limit", String(query.limit));

  const response = await apiFetch<SellerListing[], PaginationMeta>(
    `/api/v1/seller/listings${buildQuery(params)}`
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

export async function createListing(payload: ListingPayload): Promise<SellerListing> {
  const response = await apiFetch<SellerListing>("/api/v1/seller/listings", {
    method: "POST",
    body: payload,
  });
  return response.data;
}

export async function updateSellerListing(
  id: string,
  payload: Partial<ListingPayload>
): Promise<SellerListing> {
  const response = await apiFetch<SellerListing>(
    `/api/v1/seller/listings/${encodeURIComponent(id)}`,
    { method: "PATCH", body: payload }
  );
  return response.data;
}

export async function updateSellerListingStatus(
  id: string,
  status: ListingStatus
): Promise<{ _id: string; status: ListingStatus }> {
  const response = await apiFetch<{ _id: string; status: ListingStatus }>(
    `/api/v1/seller/listings/${encodeURIComponent(id)}/status`,
    { method: "PATCH", body: { status } }
  );
  return response.data;
}

export async function deleteSellerListing(
  id: string
): Promise<{ _id: string; isDeleted: true }> {
  const response = await apiFetch<{ _id: string; isDeleted: true }>(
    `/api/v1/seller/listings/${encodeURIComponent(id)}`,
    { method: "DELETE" }
  );
  return response.data;
}

export interface AdminListingsQuery {
  q?: string;
  approvalStatus?: ListingApprovalStatus;
  status?: ListingStatus;
  isFeatured?: boolean;
  page?: number;
  limit?: number;
}

export async function fetchAdminListings(
  query: AdminListingsQuery = {}
): Promise<ListingsPage<AdminListing>> {
  const params = new URLSearchParams();
  if (query.q) params.set("q", query.q);
  if (query.approvalStatus) params.set("approvalStatus", query.approvalStatus);
  if (query.status) params.set("status", query.status);
  if (query.isFeatured !== undefined) {
    params.set("isFeatured", query.isFeatured ? "true" : "false");
  }
  if (query.page !== undefined) params.set("page", String(query.page));
  if (query.limit !== undefined) params.set("limit", String(query.limit));

  const response = await apiFetch<AdminListing[], PaginationMeta>(
    `/api/v1/admin/listings${buildQuery(params)}`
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

export async function moderateListing(
  id: string,
  payload: { approvalStatus: "approved" | "rejected"; rejectionReason?: string }
): Promise<AdminListing> {
  const response = await apiFetch<AdminListing>(
    `/api/v1/admin/listings/${encodeURIComponent(id)}/moderate`,
    { method: "PATCH", body: payload }
  );
  return response.data;
}

export async function setListingFeatured(
  id: string,
  isFeatured: boolean
): Promise<{ _id: string; isFeatured: boolean }> {
  const response = await apiFetch<{ _id: string; isFeatured: boolean }>(
    `/api/v1/admin/listings/${encodeURIComponent(id)}/feature`,
    { method: "PATCH", body: { isFeatured } }
  );
  return response.data;
}

export async function adminDeleteListing(
  id: string,
  reason?: string
): Promise<{ _id: string; isDeleted: true }> {
  const response = await apiFetch<{ _id: string; isDeleted: true }>(
    `/api/v1/admin/listings/${encodeURIComponent(id)}`,
    {
      method: "DELETE",
      body: reason && reason.trim().length > 0 ? { reason: reason.trim() } : {},
    }
  );
  return response.data;
}
