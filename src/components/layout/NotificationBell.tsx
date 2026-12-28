"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Bell,
  BellOff,
  Check,
  CheckCheck,
  ChevronDown,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  useNotifications,
  type UseNotificationsResult,
} from "@/hooks/useNotifications";
import { ApiClientError } from "@/lib/api";
import { cn, formatDate } from "@/lib/utils";
import type { NotificationItem, Role } from "@/types";

const OBJECT_ID_PATTERN = /^[a-f0-9]{24}$/i;

interface NotificationBellProps {
  role: Role;
  variant?: "dropdown" | "inline";
  className?: string;
  /** Called after a notification navigation (closes mobile menus). */
  onNavigate?: () => void;
}

function formatBadgeCount(count: number): string {
  return count > 99 ? "99+" : String(count);
}

function formatNotificationTimestamp(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return formatDate(value);
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

/**
 * Maps a notification's entity + recipient role to the most useful in-app
 * destination. Unknown/missing references leave the item as read-only.
 */
export function getNotificationHref(
  notification: NotificationItem,
  role: Role
): string | null {
  const { entityType, entityId, type } = notification;
  const hasObjectId = Boolean(
    entityId && OBJECT_ID_PATTERN.test(entityId)
  );

  if (entityType === "order") {
    if (role === "admin") {
      return hasObjectId
        ? `/dashboard/admin/orders/${entityId}`
        : "/dashboard/admin/orders";
    }
    if (role === "seller") {
      return hasObjectId
        ? `/dashboard/seller/sales/${entityId}`
        : "/dashboard/seller/sales";
    }
    return hasObjectId
      ? `/dashboard/user/orders/${entityId}`
      : "/dashboard/user/orders";
  }

  if (entityType === "listing") {
    if (role === "admin") return "/dashboard/admin/listings";
    if (role === "seller") return "/dashboard/seller/listings";
    return hasObjectId ? `/listings/${entityId}` : "/browse";
  }

  if (entityType === "sellerApplication") {
    if (role === "admin") {
      return "/dashboard/admin/sellers";
    }
    if (role === "seller") return "/dashboard/seller/status";
    return "/dashboard/user/become-seller";
  }

  if (entityType === "payment") {
    if (role === "admin") return "/dashboard/admin/transactions";
    if (role === "seller") return "/dashboard/seller/sales";
    return "/dashboard/user/orders";
  }

  if (type === "admin_action") {
    if (role === "admin") return "/dashboard/admin";
    if (role === "seller") return "/dashboard/seller/status";
    return "/dashboard/user";
  }

  return null;
}

interface NotificationPanelProps {
  notifications: UseNotificationsResult;
  role: Role;
  inline?: boolean;
  onNavigate?: () => void;
}

function NotificationPanel({
  notifications,
  role,
  inline = false,
  onNavigate,
}: NotificationPanelProps) {
  const router = useRouter();
  const {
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
  } = notifications;

  async function handleMarkAll() {
    if (unreadCount === 0 || markingAll) return;
    try {
      const count = await markAllAsRead();
      if (count > 0) {
        toast.success(
          `Marked ${count} ${count === 1 ? "notification" : "notifications"} as read.`
        );
      }
    } catch (err) {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : "Could not mark all notifications as read. Please try again."
      );
    }
  }

  async function handleMarkOne(item: NotificationItem) {
    try {
      await markAsRead(item.id);
    } catch (err) {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : "Could not mark the notification as read. Please try again."
      );
    }
  }

  async function handleOpen(item: NotificationItem) {
    if (!item.isRead && !markingAll && markingId !== item.id) {
      try {
        await markAsRead(item.id);
      } catch (err) {
        toast.error(
          err instanceof ApiClientError
            ? err.message
            : "Could not mark the notification as read."
        );
      }
    }

    const href = getNotificationHref(item, role);
    if (href) {
      onNavigate?.();
      router.push(href);
    }
  }

  return (
    <div className={inline ? "overflow-hidden rounded-2xl border border-border bg-card" : ""}>
      <div
        className={cn(
          "flex items-center justify-between gap-2 border-b border-border",
          inline ? "px-3 py-2" : "px-4 py-3"
        )}
      >
        {inline ? (
          <span className="text-xs font-semibold text-muted">
            {unreadCount > 0
              ? `${unreadCount} unread`
              : "No unread notifications"}
          </span>
        ) : (
          <div className="min-w-0">
            <p className="text-sm font-bold text-foreground">Notifications</p>
            <p className="text-xs text-muted">
              {unreadCount > 0
                ? `${unreadCount} unread`
                : "You're all caught up"}
            </p>
          </div>
        )}
        <Button
          variant="ghost"
          size="sm"
          className="h-8 shrink-0 px-2 text-xs"
          loading={markingAll}
          disabled={unreadCount === 0 || markingAll}
          onClick={() => void handleMarkAll()}
        >
          {!markingAll ? (
            <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
          ) : null}
          Mark all read
        </Button>
      </div>

      {loading && items.length === 0 ? (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center justify-center gap-2 px-4 py-8 text-sm text-muted"
        >
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          Loading notifications...
        </div>
      ) : error && items.length === 0 ? (
        <div role="alert" className="px-4 py-6 text-center">
          <p className="text-sm font-semibold text-foreground">
            We couldn&apos;t load notifications
          </p>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            {error.message}
          </p>
          <Button
            variant="outline"
            size="sm"
            className="mt-3"
            onClick={() => void refresh()}
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Try again
          </Button>
        </div>
      ) : items.length === 0 ? (
        <div className="px-4 py-8 text-center">
          <BellOff className="mx-auto h-5 w-5 text-muted" aria-hidden="true" />
          <p className="mt-2 text-sm font-semibold text-foreground">
            No notifications yet
          </p>
          <p className="mx-auto mt-1 max-w-xs text-xs leading-relaxed text-muted">
            Order updates, moderation decisions, refund updates, and account
            notices will appear here.
          </p>
        </div>
      ) : (
        <>
          {error ? (
            <div
              role="alert"
              className="flex items-center justify-between gap-2 border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-900"
            >
              <span>Couldn&apos;t refresh notifications.</span>
              <button
                type="button"
                onClick={() => void refresh()}
                className="shrink-0 font-semibold underline underline-offset-2 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-300/50"
              >
                Retry
              </button>
            </div>
          ) : null}

          <ul
            className={cn(
              "divide-y divide-border overflow-y-auto",
              inline ? "max-h-80" : "max-h-96"
            )}
          >
            {items.map((item) => (
              <li
                key={item.id}
                className={cn(
                  "flex items-start gap-2 px-4 py-3",
                  !item.isRead && "bg-primary/[0.04]"
                )}
              >
                <button
                  type="button"
                  onClick={() => void handleOpen(item)}
                  className="flex min-w-0 flex-1 items-start gap-2.5 rounded-lg text-left focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20"
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "mt-1.5 h-2 w-2 shrink-0 rounded-full",
                      item.isRead ? "bg-transparent" : "bg-primary"
                    )}
                  />
                  <span className="min-w-0 flex-1">
                    <span
                      className={cn(
                        "block break-words text-sm text-foreground",
                        item.isRead ? "font-medium" : "font-bold"
                      )}
                    >
                      {item.title}
                    </span>
                    <span className="mt-0.5 block break-words text-xs leading-relaxed text-muted">
                      {item.message}
                    </span>
                    <span className="mt-1 block text-[11px] text-muted">
                      {formatNotificationTimestamp(item.createdAt)}
                    </span>
                  </span>
                </button>
                {!item.isRead ? (
                  <button
                    type="button"
                    onClick={() => void handleMarkOne(item)}
                    disabled={markingId === item.id || markingAll}
                    aria-label={`Mark "${item.title}" as read`}
                    title="Mark as read"
                    className="mt-0.5 inline-flex h-7 shrink-0 items-center justify-center gap-1 rounded-lg border border-border bg-card px-2 text-[11px] font-semibold text-muted transition-colors hover:bg-card-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20 disabled:opacity-60"
                  >
                    {markingId === item.id ? (
                      <Loader2
                        className="h-3.5 w-3.5 animate-spin"
                        aria-hidden="true"
                      />
                    ) : (
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span className="hidden sm:inline">Mark read</span>
                  </button>
                ) : null}
              </li>
            ))}
          </ul>

          {meta && meta.page < meta.totalPages ? (
            <div className="border-t border-border p-2">
              <button
                type="button"
                onClick={() => void loadMore()}
                disabled={loadingMore}
                className="flex w-full items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-semibold text-primary transition-colors hover:bg-primary/5 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20 disabled:opacity-60"
              >
                {loadingMore ? (
                  <Loader2
                    className="h-3.5 w-3.5 animate-spin"
                    aria-hidden="true"
                  />
                ) : null}
                {loadingMore ? "Loading more..." : "Load more notifications"}
              </button>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}

export function NotificationBell({
  role,
  variant = "dropdown",
  className,
  onNavigate,
}: NotificationBellProps) {
  const notifications = useNotifications();
  const { unreadCount, refresh } = notifications;
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const generatedId = useId();
  const panelId = `${generatedId}-notifications`;

  useEffect(() => {
    if (!open || variant !== "dropdown") return;

    function handlePointerDown(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, variant]);

  function toggleOpen() {
    const next = !open;
    setOpen(next);
    if (next) void refresh();
  }

  const accessibleLabel =
    unreadCount > 0
      ? `Notifications (${unreadCount} unread)`
      : "Notifications";

  if (variant === "inline") {
    return (
      <div className={className}>
        <button
          type="button"
          onClick={toggleOpen}
          aria-expanded={open}
          aria-controls={panelId}
          className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium text-stone-700 transition-colors hover:bg-card-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20"
        >
          <Bell className="h-4 w-4" aria-hidden="true" />
          <span className="flex-1 text-left">Notifications</span>
          {unreadCount > 0 ? (
            <span
              aria-hidden="true"
              className="inline-flex min-w-5 items-center justify-center rounded-full bg-danger px-1.5 py-0.5 text-[10px] font-bold leading-none text-white"
            >
              {formatBadgeCount(unreadCount)}
            </span>
          ) : null}
          <ChevronDown
            className={cn(
              "h-4 w-4 text-muted transition-transform",
              open && "rotate-180"
            )}
            aria-hidden="true"
          />
        </button>
        {open ? (
          <div id={panelId} className="mt-1">
            <NotificationPanel
              notifications={notifications}
              role={role}
              inline
              onNavigate={onNavigate}
            />
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <div ref={containerRef} className={cn("relative", className)}>
      <button
        type="button"
        onClick={toggleOpen}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        aria-label={accessibleLabel}
        className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-card text-foreground transition-colors hover:bg-card-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
      >
        <Bell className="h-5 w-5" aria-hidden="true" />
        {unreadCount > 0 ? (
          <span
            aria-hidden="true"
            className="absolute -right-1 -top-1 inline-flex min-w-5 items-center justify-center rounded-full bg-danger px-1.5 py-0.5 text-[10px] font-bold leading-none text-white ring-2 ring-card"
          >
            {formatBadgeCount(unreadCount)}
          </span>
        ) : null}
      </button>

      {open ? (
        <div
          id={panelId}
          role="dialog"
          aria-label="Notifications"
          className="absolute right-0 z-50 mt-2 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-border bg-card shadow-lg shadow-stone-900/10"
        >
          <NotificationPanel
            notifications={notifications}
            role={role}
            onNavigate={() => {
              setOpen(false);
              onNavigate?.();
            }}
          />
        </div>
      ) : null}
    </div>
  );
}
