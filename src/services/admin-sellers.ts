import { apiFetch } from "@/lib/api";
import type {
  AdminSellerAccount,
  AdminSellerOverview,
  PaginationMeta,
  SellerStatus,
} from "@/types";

export interface AdminSellersQuery {
  sellerStatus?: SellerStatus;
  search?: string;
  isSuspended?: boolean;
  page?: number;
  limit?: number;
}

export interface AdminSellersPage {
  items: AdminSellerAccount[];
  meta: PaginationMeta;
}

export async function fetchAdminSellers(
  query: AdminSellersQuery = {}
): Promise<AdminSellersPage> {
  const params = new URLSearchParams();
  if (query.sellerStatus) params.set("sellerStatus", query.sellerStatus);
  if (query.search?.trim()) params.set("search", query.search.trim());
  if (query.isSuspended !== undefined) {
    params.set("isSuspended", query.isSuspended ? "true" : "false");
  }
  if (query.page !== undefined) params.set("page", String(query.page));
  if (query.limit !== undefined) params.set("limit", String(query.limit));
  const qs = params.toString();

  const response = await apiFetch<AdminSellerAccount[], PaginationMeta>(
    `/api/v1/admin/sellers${qs ? `?${qs}` : ""}`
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

export interface SuspendSellerPayload {
  isSuspended: boolean;
  reason?: string;
}

export async function setSellerSuspension(
  sellerId: string,
  payload: SuspendSellerPayload
): Promise<{ _id: string; isSuspended: boolean }> {
  const body: SuspendSellerPayload = { isSuspended: payload.isSuspended };
  const reason = payload.reason?.trim();
  if (reason) body.reason = reason;

  const response = await apiFetch<{ _id: string; isSuspended: boolean }>(
    `/api/v1/admin/sellers/${encodeURIComponent(sellerId)}/suspend`,
    { method: "PATCH", body }
  );
  return response.data;
}

export async function fetchAdminSellerOverview(
  sellerId: string
): Promise<AdminSellerOverview> {
  const response = await apiFetch<AdminSellerOverview>(
    `/api/v1/admin/sellers/${encodeURIComponent(sellerId)}/overview`
  );
  return response.data;
}
