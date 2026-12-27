import { apiFetch } from "@/lib/api";
import type { Order, OrderStatus, PaginationMeta } from "@/types";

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
