"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ApiClientError } from "@/lib/api";
import {
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "@/services/notifications";
import type { NotificationItem, PaginationMeta } from "@/types";

const PAGE_LIMIT = 20;
const POLL_INTERVAL_MS = 60_000;

function toApiClientError(
  err: unknown,
  fallbackMessage: string
): ApiClientError {
  return err instanceof ApiClientError
    ? err
    : new ApiClientError(500, "UNKNOWN", fallbackMessage);
}

export interface UseNotificationsResult {
  items: NotificationItem[];
  unreadCount: number;
  meta: PaginationMeta | undefined;
  loading: boolean;
  loadingMore: boolean;
  error: ApiClientError | null;
  markingId: string | null;
  markingAll: boolean;
  refresh: () => Promise<void>;
  loadMore: () => Promise<void>;
  markAsRead: (notificationId: string) => Promise<void>;
  markAllAsRead: () => Promise<number>;
}

/**
 * Loads the signed-in user's persistent notifications from the API and exposes
 * pagination plus read/unread mutations. Refreshes on window focus and on a
 * gentle interval so new lifecycle notifications appear without a reload.
 */
export function useNotifications(enabled = true): UseNotificationsResult {
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [meta, setMeta] = useState<PaginationMeta | undefined>();
  const [loading, setLoading] = useState(enabled);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<ApiClientError | null>(null);
  const [markingId, setMarkingId] = useState<string | null>(null);
  const [markingAll, setMarkingAll] = useState(false);

  const requestIdRef = useRef(0);
  const itemsRef = useRef<NotificationItem[]>([]);
  const metaRef = useRef<PaginationMeta | undefined>(undefined);
  const unreadCountRef = useRef(0);
  const loadingMoreRef = useRef(false);
  const markingIdRef = useRef<string | null>(null);
  const markingAllRef = useRef(false);

  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  useEffect(() => {
    metaRef.current = meta;
  }, [meta]);

  useEffect(() => {
    unreadCountRef.current = unreadCount;
  }, [unreadCount]);

  const loadFirstPage = useCallback(async (): Promise<void> => {
    const requestId = ++requestIdRef.current;

    try {
      const result = await fetchNotifications({
        page: 1,
        limit: PAGE_LIMIT,
      });
      if (requestId !== requestIdRef.current) return;
      itemsRef.current = result.items;
      metaRef.current = result.meta;
      unreadCountRef.current = result.unreadCount;
      setItems(result.items);
      setMeta(result.meta);
      setUnreadCount(result.unreadCount);
      setError(null);
    } catch (err) {
      if (requestId !== requestIdRef.current) return;
      setError(toApiClientError(err, "Unable to load your notifications."));
    } finally {
      if (requestId === requestIdRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!enabled) {
      requestIdRef.current += 1;
      itemsRef.current = [];
      metaRef.current = undefined;
      unreadCountRef.current = 0;
      return;
    }

    const requestId = ++requestIdRef.current;
    let cancelled = false;

    async function load(): Promise<void> {
      try {
        const result = await fetchNotifications({
          page: 1,
          limit: PAGE_LIMIT,
        });
        if (cancelled || requestId !== requestIdRef.current) return;
        itemsRef.current = result.items;
        metaRef.current = result.meta;
        unreadCountRef.current = result.unreadCount;
        setItems(result.items);
        setMeta(result.meta);
        setUnreadCount(result.unreadCount);
        setError(null);
      } catch (err) {
        if (cancelled || requestId !== requestIdRef.current) return;
        setError(toApiClientError(err, "Unable to load your notifications."));
      } finally {
        if (!cancelled && requestId === requestIdRef.current) {
          setLoading(false);
        }
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [enabled]);

  useEffect(() => {
    if (!enabled) return;

    function refreshInBackground() {
      if (document.visibilityState === "visible") {
        void loadFirstPage();
      }
    }

    window.addEventListener("focus", refreshInBackground);
    const interval = window.setInterval(refreshInBackground, POLL_INTERVAL_MS);
    return () => {
      window.removeEventListener("focus", refreshInBackground);
      window.clearInterval(interval);
    };
  }, [enabled, loadFirstPage]);

  const refresh = useCallback(async (): Promise<void> => {
    await loadFirstPage();
  }, [loadFirstPage]);

  const loadMore = useCallback(async (): Promise<void> => {
    const currentMeta = metaRef.current;
    if (
      loadingMoreRef.current ||
      !currentMeta ||
      currentMeta.page >= currentMeta.totalPages
    ) {
      return;
    }

    const requestId = requestIdRef.current;
    loadingMoreRef.current = true;
    setLoadingMore(true);
    try {
      const nextPage = currentMeta.page + 1;
      const result = await fetchNotifications({
        page: nextPage,
        limit: PAGE_LIMIT,
      });
      if (requestId !== requestIdRef.current) return;

      const seen = new Set(itemsRef.current.map((item) => item.id));
      const merged = [
        ...itemsRef.current,
        ...result.items.filter((item) => !seen.has(item.id)),
      ];
      itemsRef.current = merged;
      metaRef.current = { ...result.meta, page: nextPage };
      unreadCountRef.current = result.unreadCount;
      setItems(merged);
      setMeta(metaRef.current);
      setUnreadCount(result.unreadCount);
      setError(null);
    } catch (err) {
      if (requestId === requestIdRef.current) {
        setError(
          toApiClientError(err, "Unable to load more notifications.")
        );
      }
    } finally {
      loadingMoreRef.current = false;
      setLoadingMore(false);
    }
  }, []);

  const markAsRead = useCallback(
    async (notificationId: string): Promise<void> => {
      const target = itemsRef.current.find(
        (item) => item.id === notificationId
      );
      if (!target || target.isRead) return;
      if (markingIdRef.current || markingAllRef.current) return;

      markingIdRef.current = notificationId;
      setMarkingId(notificationId);
      try {
        await markNotificationRead(notificationId);
        const readAt = new Date().toISOString();
        const updated = itemsRef.current.map((item) =>
          item.id === notificationId
            ? { ...item, isRead: true, readAt: item.readAt ?? readAt }
            : item
        );
        itemsRef.current = updated;
        setItems(updated);
        const nextUnread = Math.max(0, unreadCountRef.current - 1);
        unreadCountRef.current = nextUnread;
        setUnreadCount(nextUnread);
      } catch (err) {
        throw toApiClientError(
          err,
          "Could not mark the notification as read."
        );
      } finally {
        markingIdRef.current = null;
        setMarkingId(null);
      }
    },
    []
  );

  const markAllAsRead = useCallback(async (): Promise<number> => {
    if (unreadCountRef.current === 0) return 0;
    if (markingAllRef.current) return 0;

    markingAllRef.current = true;
    setMarkingAll(true);
    try {
      const result = await markAllNotificationsRead();
      const readAt = new Date().toISOString();
      const updated = itemsRef.current.map((item) =>
        item.isRead ? item : { ...item, isRead: true, readAt: item.readAt ?? readAt }
      );
      itemsRef.current = updated;
      unreadCountRef.current = 0;
      setItems(updated);
      setUnreadCount(0);
      return result.updatedCount;
    } catch (err) {
      throw toApiClientError(
        err,
        "Could not mark all notifications as read."
      );
    } finally {
      markingAllRef.current = false;
      setMarkingAll(false);
    }
  }, []);

  if (!enabled) {
    return {
      items: [],
      unreadCount: 0,
      meta: undefined,
      loading: false,
      loadingMore: false,
      error: null,
      markingId: null,
      markingAll: false,
      refresh: async () => {},
      loadMore: async () => {},
      markAsRead: async () => {},
      markAllAsRead: async () => 0,
    };
  }

  return {
    items,
    unreadCount,
    meta,
    loading,
    loadingMore,
    error,
    markingId,
    markingAll,
    refresh,
    loadMore,
    markAsRead,
    markAllAsRead,
  };
}
