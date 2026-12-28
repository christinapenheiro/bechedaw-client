import { apiFetch } from "@/lib/api";
import type {
  EscrowStatus,
  Order,
  OrderStatus,
  PaginationMeta,
  PaymentStatus,
  PaymentSummary,
} from "@/types";

export interface MyOrdersQuery {
  status?: OrderStatus;
  page?: number;
  limit?: number;
}

export interface OrdersPage {
  items: Order[];
  meta: PaginationMeta;
}

export interface ShipOrderPayload {
  courierName?: string;
  trackingNumber?: string;
}

function buildQuery(params: URLSearchParams): string {
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

async function fetchOrdersPage(
  path: string,
  query: MyOrdersQuery = {},
  defaultLimit = 20
): Promise<OrdersPage> {
  const params = new URLSearchParams();
  if (query.status) params.set("status", query.status);
  if (query.page !== undefined) params.set("page", String(query.page));
  if (query.limit !== undefined) params.set("limit", String(query.limit));

  const response = await apiFetch<Order[], PaginationMeta>(
    `${path}${buildQuery(params)}`
  );
  const items = response.data;
  return {
    items,
    meta:
      response.meta ?? {
        page: query.page ?? 1,
        limit: query.limit ?? defaultLimit,
        total: items.length,
        totalPages: items.length > 0 ? 1 : 0,
      },
  };
}

export async function fetchMyPurchases(
  query: MyOrdersQuery = {}
): Promise<OrdersPage> {
  return fetchOrdersPage("/api/v1/orders/my-purchases", query, 20);
}

export async function fetchMySales(
  query: MyOrdersQuery = {}
): Promise<OrdersPage> {
  return fetchOrdersPage("/api/v1/orders/my-sales", query, 20);
}

export async function fetchOrderDetail(id: string): Promise<Order> {
  const response = await apiFetch<Order>(
    `/api/v1/orders/${encodeURIComponent(id)}`
  );
  return response.data;
}

export async function shipOrder(
  id: string,
  payload: ShipOrderPayload
): Promise<Order> {
  const body: ShipOrderPayload = {};
  const courierName = payload.courierName?.trim();
  const trackingNumber = payload.trackingNumber?.trim();
  if (courierName) body.courierName = courierName;
  if (trackingNumber) body.trackingNumber = trackingNumber;

  const response = await apiFetch<Order>(
    `/api/v1/orders/${encodeURIComponent(id)}/ship`,
    { method: "PATCH", body }
  );
  return response.data;
}

export async function confirmSellerDelivery(id: string): Promise<Order> {
  const response = await apiFetch<Order>(
    `/api/v1/orders/${encodeURIComponent(id)}/seller-deliver`,
    { method: "PATCH" }
  );
  return response.data;
}

export async function confirmBuyerDelivery(id: string): Promise<Order> {
  const response = await apiFetch<Order>(
    `/api/v1/orders/${encodeURIComponent(id)}/buyer-deliver`,
    { method: "PATCH" }
  );
  return response.data;
}

export async function requestOrderRefund(
  id: string,
  payload: { reason: string }
): Promise<Order> {
  const response = await apiFetch<Order>(
    `/api/v1/orders/${encodeURIComponent(id)}/refund-request`,
    { method: "POST", body: { reason: payload.reason.trim() } }
  );
  return response.data;
}

export interface AdminOrdersQuery {
  search?: string;
  status?: OrderStatus;
  paymentStatus?: PaymentStatus;
  escrowStatus?: EscrowStatus;
  from?: string;
  to?: string;
  page?: number;
  limit?: number;
}

export async function fetchAdminOrders(
  query: AdminOrdersQuery = {}
): Promise<OrdersPage> {
  const params = new URLSearchParams();
  if (query.search?.trim()) params.set("search", query.search.trim());
  if (query.status) params.set("status", query.status);
  if (query.paymentStatus) params.set("paymentStatus", query.paymentStatus);
  if (query.escrowStatus) params.set("escrowStatus", query.escrowStatus);
  if (query.from) params.set("from", query.from);
  if (query.to) params.set("to", query.to);
  if (query.page !== undefined) params.set("page", String(query.page));
  if (query.limit !== undefined) params.set("limit", String(query.limit));
  const qs = params.toString();

  const response = await apiFetch<Order[], PaginationMeta>(
    `/api/v1/admin/orders${qs ? `?${qs}` : ""}`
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

export interface AdminOrderOverridePayload {
  action: "complete" | "refund";
  reason: string;
}

export async function adminOverrideOrder(
  id: string,
  payload: AdminOrderOverridePayload
): Promise<Order> {
  const response = await apiFetch<Order>(
    `/api/v1/admin/orders/${encodeURIComponent(id)}/override`,
    {
      method: "PATCH",
      body: { action: payload.action, reason: payload.reason.trim() },
    }
  );
  return response.data;
}

export interface AdminRefundDecisionPayload {
  decision: "approved" | "rejected";
  adminNote?: string;
}

export interface AdminRefundDecisionResult {
  order: Order;
  payment: PaymentSummary | null;
}

export async function decideAdminRefund(
  id: string,
  payload: AdminRefundDecisionPayload
): Promise<AdminRefundDecisionResult> {
  const body: AdminRefundDecisionPayload = { decision: payload.decision };
  const adminNote = payload.adminNote?.trim();
  if (adminNote) body.adminNote = adminNote;

  const response = await apiFetch<AdminRefundDecisionResult>(
    `/api/v1/admin/orders/${encodeURIComponent(id)}/refund-decision`,
    { method: "PATCH", body }
  );
  return response.data;
}
