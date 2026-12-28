import { apiFetch } from "@/lib/api";
import type {
  NotificationItem,
  NotificationsResponse,
  PaginationMeta,
} from "@/types";

export interface NotificationsQuery {
  isRead?: boolean;
  page?: number;
  limit?: number;
}

export interface NotificationsPage {
  items: NotificationItem[];
  unreadCount: number;
  meta: PaginationMeta;
}

export async function fetchNotifications(
  query: NotificationsQuery = {}
): Promise<NotificationsPage> {
  const params = new URLSearchParams();
  if (query.isRead !== undefined) {
    params.set("isRead", query.isRead ? "true" : "false");
  }
  if (query.page !== undefined) params.set("page", String(query.page));
  if (query.limit !== undefined) params.set("limit", String(query.limit));
  const qs = params.toString();

  const response = await apiFetch<NotificationsResponse, PaginationMeta>(
    `/api/v1/notifications${qs ? `?${qs}` : ""}`
  );
  const items = response.data.items;
  return {
    items,
    unreadCount: response.data.unreadCount,
    meta:
      response.meta ?? {
        page: query.page ?? 1,
        limit: query.limit ?? 20,
        total: items.length,
        totalPages: items.length > 0 ? 1 : 0,
      },
  };
}

export async function markNotificationRead(
  notificationId: string
): Promise<{ _id: string; isRead: true }> {
  const response = await apiFetch<{ _id: string; isRead: true }>(
    `/api/v1/notifications/${encodeURIComponent(notificationId)}/read`,
    { method: "PATCH" }
  );
  return response.data;
}

export async function markAllNotificationsRead(): Promise<{
  updatedCount: number;
}> {
  const response = await apiFetch<{ updatedCount: number }>(
    "/api/v1/notifications/read-all",
    { method: "PATCH" }
  );
  return response.data;
}
