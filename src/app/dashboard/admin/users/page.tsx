"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  ArrowLeft,
  Ban,
  CheckCircle2,
  Eye,
  Mail,
  MapPin,
  Phone,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Star,
  Store,
  Unlock,
  UserRound,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { OrderStatusBadge } from "@/components/orders/OrderBadges";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { LoadingPanel } from "@/components/ui/loading-panel";
import { Textarea } from "@/components/ui/textarea";
import { ApiClientError } from "@/lib/api";
import { cn, formatBdt, formatDate, getInitials } from "@/lib/utils";
import {
  banUserPayloadSchema,
  promoteSellerPayloadSchema,
} from "@/schemas/admin";
import {
  fetchAdminUserDetail,
  fetchAdminUsers,
  promoteUserToSeller,
  setUserBanned,
} from "@/services/users";
import type {
  AdminUser,
  AdminUserDetail,
  PaginationMeta,
  Role,
} from "@/types";

const ADMIN_ROLES: Role[] = ["admin"];
const PAGE_LIMIT = 10;

type BannedFilter = "all" | "banned" | "active";

const BANNED_FILTERS: { value: BannedFilter; label: string }[] = [
  { value: "all", label: "All users" },
  { value: "active", label: "Active" },
  { value: "banned", label: "Banned" },
];

type UserAction = "ban" | "unban" | "promote";

interface UserActionPanel {
  userId: string;
  action: UserAction;
}

export default function AdminUsersPage() {
  return (
    <RequireAuth roles={ADMIN_ROLES}>
      <AdminUsers />
    </RequireAuth>
  );
}

function AdminUsers() {
  const [searchInput, setSearchInput] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [bannedFilter, setBannedFilter] = useState<BannedFilter>("all");
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<AdminUser[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | undefined>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiClientError | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [detail, setDetail] = useState<AdminUserDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<ApiClientError | null>(null);

  const [panel, setPanel] = useState<UserActionPanel | null>(null);
  const [reason, setReason] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [businessDescription, setBusinessDescription] = useState("");
  const [panelError, setPanelError] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);

  const requestIdRef = useRef(0);
  const detailRequestIdRef = useRef(0);

  useEffect(() => {
    const requestId = ++requestIdRef.current;
    let cancelled = false;

    async function load(): Promise<void> {
      try {
        const result = await fetchAdminUsers({
          search: appliedSearch || undefined,
          isBanned:
            bannedFilter === "all" ? undefined : bannedFilter === "banned",
          page,
          limit: PAGE_LIMIT,
        });
        if (cancelled || requestId !== requestIdRef.current) return;
        setItems(result.items);
        setMeta(result.meta);
        setError(null);
      } catch (err) {
        if (cancelled || requestId !== requestIdRef.current) return;
        setError(
          err instanceof ApiClientError
            ? err
            : new ApiClientError(500, "UNKNOWN", "Unable to load users.")
        );
      } finally {
        if (!cancelled && requestId === requestIdRef.current) setLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [appliedSearch, bannedFilter, page, reloadToken]);

  function reload() {
    setLoading(true);
    setReloadToken((token) => token + 1);
  }

  function resetForFilterChange() {
    setLoading(true);
    setPage(1);
    setPanel(null);
    setPanelError(null);
  }

  function handleFilterChange(next: BannedFilter) {
    if (next === bannedFilter) return;
    setBannedFilter(next);
    resetForFilterChange();
  }

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = searchInput.trim();
    if (trimmed === appliedSearch && page === 1) {
      reload();
      return;
    }
    setSearchInput(trimmed);
    setAppliedSearch(trimmed);
    resetForFilterChange();
  }

  function clearSearch() {
    if (!searchInput && !appliedSearch) return;
    setSearchInput("");
    setAppliedSearch("");
    resetForFilterChange();
  }

  function openPanel(user: AdminUser, action: UserAction) {
    setPanel((current) =>
      current?.userId === user.id && current.action === action
        ? null
        : { userId: user.id, action }
    );
    setReason("");
    setBusinessName(user.businessName ?? "");
    setBusinessDescription(user.businessDescription ?? "");
    setPanelError(null);
  }

  function closePanel() {
    setPanel(null);
    setReason("");
    setBusinessName("");
    setBusinessDescription("");
    setPanelError(null);
  }

  function updateUserInState(updated: Pick<AdminUser, "id" | "isBanned">) {
    setItems((current) =>
      current.map((item) =>
        item.id === updated.id
          ? { ...item, isBanned: updated.isBanned }
          : item
      )
    );
    setDetail((current) =>
      current && current.user.id === updated.id
        ? {
            ...current,
            user: { ...current.user, isBanned: updated.isBanned },
          }
        : current
    );
  }

  async function handleViewDetail(user: AdminUser) {
    if (selectedUserId === user.id) {
      setSelectedUserId(null);
      setDetail(null);
      setDetailError(null);
      return;
    }

    const requestId = ++detailRequestIdRef.current;
    setSelectedUserId(user.id);
    setDetail(null);
    setDetailError(null);
    setDetailLoading(true);
    try {
      const result = await fetchAdminUserDetail(user.id);
      if (requestId !== detailRequestIdRef.current) return;
      setDetail(result);
    } catch (err) {
      if (requestId !== detailRequestIdRef.current) return;
      setDetailError(
        err instanceof ApiClientError
          ? err
          : new ApiClientError(500, "UNKNOWN", "Unable to load user details.")
      );
    } finally {
      if (requestId === detailRequestIdRef.current) setDetailLoading(false);
    }
  }

  function closeDetail() {
    detailRequestIdRef.current += 1;
    setSelectedUserId(null);
    setDetail(null);
    setDetailError(null);
    setDetailLoading(false);
  }

  async function handleBan(user: AdminUser, nextBanned: boolean) {
    const parsed = banUserPayloadSchema.safeParse({
      isBanned: nextBanned,
      reason: reason.trim() ? reason.trim() : undefined,
    });
    if (!parsed.success) {
      setPanelError(
        parsed.error.issues[0]?.message ?? "Please check the reason field."
      );
      return;
    }

    setProcessing(true);
    setPanelError(null);
    try {
      const result = await setUserBanned(user.id, parsed.data);
      updateUserInState({ id: user.id, isBanned: result.isBanned });
      toast.success(
        result.isBanned
          ? `${user.name} has been banned.`
          : `${user.name} has been unbanned and notified.`
      );
      closePanel();
      reload();
    } catch (err) {
      const message =
        err instanceof ApiClientError
          ? err.message
          : "Could not update this account. Please try again.";
      setPanelError(message);
      toast.error(message);
    } finally {
      setProcessing(false);
    }
  }

  async function handlePromote(user: AdminUser) {
    const parsed = promoteSellerPayloadSchema.safeParse({
      businessName: businessName.trim() ? businessName.trim() : undefined,
      businessDescription: businessDescription.trim()
        ? businessDescription.trim()
        : undefined,
    });
    if (!parsed.success) {
      setPanelError(
        parsed.error.issues[0]?.message ?? "Please check the promotion fields."
      );
      return;
    }

    setProcessing(true);
    setPanelError(null);
    try {
      const result = await promoteUserToSeller(user.id, parsed.data);
      toast.success(
        `${result.user.name} is now an approved seller. An audit application was recorded.`
      );
      closePanel();
      if (selectedUserId === user.id) {
        closeDetail();
      }
      if (items.length === 1 && page > 1) {
        setLoading(true);
        setPage((current) => current - 1);
      } else {
        reload();
      }
    } catch (err) {
      const message =
        err instanceof ApiClientError
          ? err.message
          : "Could not promote this user to seller. Please try again.";
      setPanelError(message);
      toast.error(message);
    } finally {
      setProcessing(false);
    }
  }

  const hasActiveFilters = bannedFilter !== "all" || Boolean(appliedSearch);

  return (
    <>
      <DashboardHeader
        badge={
          <span className="inline-flex items-center gap-1.5 rounded-full bg-stone-900 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-white">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Administrator
          </span>
        }
        title="User governance"
        description="Search buyer accounts, review account details and recent orders, ban or unban users, and promote eligible buyers to sellers."
        actions={
          <Link
            href="/dashboard/admin"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 text-sm font-semibold text-foreground transition-colors hover:bg-card-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Admin dashboard
          </Link>
        }
      />

      <div className="mb-6 space-y-4 rounded-3xl border border-border bg-card p-4 shadow-sm sm:p-5">
        <form
          role="search"
          onSubmit={handleSearchSubmit}
          className="flex flex-col gap-2 sm:flex-row"
        >
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <label htmlFor="admin-user-search" className="sr-only">
              Search users
            </label>
            <input
              id="admin-user-search"
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search by name or email..."
              className="h-11 w-full rounded-xl border border-border bg-card pl-9 pr-3 text-sm text-foreground shadow-sm placeholder:text-muted/70 focus-visible:border-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/15"
            />
          </div>
          <div className="flex gap-2">
            <Button type="submit" variant="outline">
              <Search className="h-4 w-4" aria-hidden="true" />
              Search
            </Button>
            {searchInput || appliedSearch ? (
              <Button type="button" variant="ghost" onClick={clearSearch}>
                <X className="h-4 w-4" aria-hidden="true" />
                Clear
              </Button>
            ) : null}
          </div>
        </form>

        <div className="flex flex-wrap items-center gap-2">
          {BANNED_FILTERS.map((filter) => (
            <button
              key={filter.value}
              type="button"
              onClick={() => handleFilterChange(filter.value)}
              aria-pressed={bannedFilter === filter.value}
              className={cn(
                "h-10 rounded-xl border px-4 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25",
                bannedFilter === filter.value
                  ? "border-primary bg-primary text-primary-foreground shadow-sm"
                  : "border-border bg-card text-foreground hover:bg-card-muted"
              )}
            >
              {filter.label}
            </button>
          ))}
          <Button
            variant="ghost"
            className="ml-auto"
            loading={loading && items.length > 0}
            onClick={reload}
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Refresh
          </Button>
        </div>
      </div>

      {selectedUserId ? (
        <section
          aria-label="User details"
          className="mb-6 rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-6"
        >
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-foreground">User details</h2>
            <Button variant="ghost" size="sm" onClick={closeDetail}>
              <X className="h-4 w-4" aria-hidden="true" />
              Close details
            </Button>
          </div>
          {detailLoading ? (
            <LoadingPanel label="Loading user details..." />
          ) : detailError ? (
            <div
              role="alert"
              className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-900"
            >
              <p>{detailError.message}</p>
              <Button
                variant="outline"
                size="sm"
                className="mt-3"
                onClick={() => {
                  const user = items.find((item) => item.id === selectedUserId);
                  if (user) {
                    setSelectedUserId(null);
                    void handleViewDetail(user);
                  }
                }}
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Try again
              </Button>
            </div>
          ) : detail ? (
            <UserDetailContent detail={detail} onClose={closeDetail} />
          ) : null}
        </section>
      ) : null}

      {loading && items.length === 0 ? (
        <LoadingPanel label="Loading users..." withSkeleton />
      ) : error ? (
        <section
          role="alert"
          className="rounded-3xl border border-red-200 bg-red-50 p-6 sm:p-8"
        >
          <h2 className="text-lg font-bold text-red-950">
            We couldn&apos;t load users
          </h2>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-red-900">
            {error.message}
          </p>
          <Button variant="outline" className="mt-5" onClick={reload}>
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Try again
          </Button>
        </section>
      ) : items.length === 0 ? (
        <section className="rounded-3xl border border-dashed border-border bg-card/70 p-8 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-card-muted text-stone-600">
            <UserRound className="h-6 w-6" aria-hidden="true" />
          </span>
          <h2 className="mt-4 text-lg font-bold text-foreground">
            No users found
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">
            {hasActiveFilters
              ? "No buyer accounts match these filters right now. Try clearing the search or choosing a different account status."
              : "Buyer accounts will appear here once users register."}
          </p>
          {hasActiveFilters ? (
            <Button
              variant="outline"
              className="mt-5"
              onClick={() => {
                setBannedFilter("all");
                setSearchInput("");
                setAppliedSearch("");
                resetForFilterChange();
              }}
            >
              Reset filters
            </Button>
          ) : null}
        </section>
      ) : (
        <ul className="space-y-5">
          {items.map((user) => {
            const isPanelOpen = panel?.userId === user.id;
            const action = isPanelOpen ? panel.action : null;
            const isBusy = processing && isPanelOpen;

            return (
              <li
                key={user.id}
                className="rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex min-w-0 items-start gap-3">
                    <UserAvatar name={user.name} image={user.image} />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="break-words text-lg font-bold text-foreground">
                          {user.name}
                        </h2>
                        {user.isBanned ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-red-100 px-2.5 py-1 text-xs font-semibold text-red-800 ring-1 ring-red-200">
                            <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                            Banned
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-200">
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Active
                          </span>
                        )}
                        {user.emailVerified ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-800 ring-1 ring-sky-200">
                            Email verified
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-1 flex items-center gap-1.5 break-all text-sm text-muted">
                        <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        {user.email}
                      </p>
                      <p className="mt-1 text-xs text-muted">
                        Joined {formatDate(user.createdAt)}
                        {user.phone ? ` - ${user.phone}` : ""}
                      </p>
                    </div>
                  </div>
                  <div className="text-right text-xs text-muted">
                    <p className="inline-flex items-center gap-1">
                      <Star className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
                      {user.ratingCount > 0
                        ? `${user.ratingAverage.toFixed(1)} / 5 (${user.ratingCount})`
                        : "No reviews yet"}
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-4">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => void handleViewDetail(user)}
                  >
                    <Eye className="h-4 w-4" aria-hidden="true" />
                    {selectedUserId === user.id
                      ? "Hide details"
                      : "View details & orders"}
                  </Button>
                  <Button
                    variant={user.isBanned ? "outline" : "danger"}
                    size="sm"
                    disabled={isBusy}
                    onClick={() =>
                      openPanel(user, user.isBanned ? "unban" : "ban")
                    }
                  >
                    {user.isBanned ? (
                      <Unlock className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Ban className="h-4 w-4" aria-hidden="true" />
                    )}
                    {user.isBanned ? "Unban account" : "Ban account"}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={user.isBanned || isBusy}
                    title={
                      user.isBanned
                        ? "Unban this account before promoting it to seller."
                        : undefined
                    }
                    onClick={() => openPanel(user, "promote")}
                  >
                    <Store className="h-4 w-4" aria-hidden="true" />
                    Promote to seller
                  </Button>
                </div>

                {action === "ban" || action === "unban" ? (
                  <div
                    className={cn(
                      "mt-4 rounded-2xl border p-4",
                      action === "ban"
                        ? "border-red-200 bg-red-50"
                        : "border-emerald-200 bg-emerald-50"
                    )}
                  >
                    <p
                      className={cn(
                        "text-sm font-medium",
                        action === "ban" ? "text-red-950" : "text-emerald-950"
                      )}
                    >
                      {action === "ban"
                        ? `Ban ${user.name}? The account will be blocked from signing in and using marketplace actions. The user is notified when unbanned.`
                        : `Unban ${user.name}? The account will regain access and the user will be notified.`}
                    </p>
                    <label
                      htmlFor={`user-reason-${user.id}`}
                      className={cn(
                        "mt-3 block text-xs font-semibold uppercase tracking-wider",
                        action === "ban" ? "text-red-700" : "text-emerald-800"
                      )}
                    >
                      Reason (optional, audit only)
                    </label>
                    <Textarea
                      id={`user-reason-${user.id}`}
                      rows={2}
                      maxLength={300}
                      value={reason}
                      onChange={(event) => {
                        setReason(event.target.value);
                        if (panelError) setPanelError(null);
                      }}
                      placeholder="Internal reason for the admin audit record."
                      invalid={Boolean(panelError)}
                      className="mt-1.5"
                    />
                    {panelError ? (
                      <p role="alert" className="mt-1.5 text-sm text-danger">
                        {panelError}
                      </p>
                    ) : null}
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        variant={action === "ban" ? "danger" : "primary"}
                        loading={isBusy}
                        onClick={() =>
                          void handleBan(user, action === "ban")
                        }
                      >
                        {action === "ban" ? (
                          <Ban className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <Unlock className="h-4 w-4" aria-hidden="true" />
                        )}
                        {isBusy
                          ? action === "ban"
                            ? "Banning..."
                            : "Unbanning..."
                          : action === "ban"
                            ? "Confirm ban"
                            : "Confirm unban"}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={isBusy}
                        onClick={closePanel}
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : null}

                {action === "promote" ? (
                  <div className="mt-4 rounded-2xl border border-primary/30 bg-primary/[0.04] p-4">
                    <p className="text-sm font-medium text-foreground">
                      Promote {user.name} directly to an approved seller? A
                      seller account and an audit application marked as
                      admin-promoted will be created without an NID document.
                    </p>
                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      <Field
                        id={`promote-name-${user.id}`}
                        label="Business name"
                      >
                        <Input
                          id={`promote-name-${user.id}`}
                          value={businessName}
                          maxLength={100}
                          onChange={(event) => {
                            setBusinessName(event.target.value);
                            if (panelError) setPanelError(null);
                          }}
                          placeholder={user.name}
                        />
                      </Field>
                      <Field
                        id={`promote-description-${user.id}`}
                        label="Business description"
                      >
                        <Textarea
                          id={`promote-description-${user.id}`}
                          rows={2}
                          value={businessDescription}
                          maxLength={1000}
                          onChange={(event) => {
                            setBusinessDescription(event.target.value);
                            if (panelError) setPanelError(null);
                          }}
                          placeholder="Short public description of the seller's shop."
                          className="min-h-0"
                        />
                      </Field>
                    </div>
                    {panelError ? (
                      <p role="alert" className="mt-2 text-sm text-danger">
                        {panelError}
                      </p>
                    ) : null}
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        loading={isBusy}
                        onClick={() => void handlePromote(user)}
                      >
                        <Store className="h-4 w-4" aria-hidden="true" />
                        {isBusy ? "Promoting..." : "Confirm promotion"}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={isBusy}
                        onClick={closePanel}
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}

      {meta && meta.totalPages > 1 ? (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-3 text-sm">
          <p className="text-muted">
            Page {meta.page} of {meta.totalPages} - {meta.total}{" "}
            {meta.total === 1 ? "user" : "users"}
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1 || loading}
              onClick={() => {
                setLoading(true);
                closePanel();
                setPage((current) => Math.max(1, current - 1));
              }}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= meta.totalPages || loading}
              onClick={() => {
                setLoading(true);
                closePanel();
                setPage((current) => current + 1);
              }}
            >
              Next
            </Button>
          </div>
        </div>
      ) : null}
    </>
  );
}

function UserAvatar({
  name,
  image,
}: {
  name: string;
  image: string | null;
}) {
  if (image) {
    return (
      <span
        role="img"
        aria-label={`${name} avatar`}
        className="h-10 w-10 shrink-0 rounded-full bg-cover bg-center ring-1 ring-border"
        style={{ backgroundImage: `url("${image.replace(/"/g, "%22")}")` }}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-bold text-primary"
    >
      {getInitials(name)}
    </span>
  );
}

function UserDetailContent({
  detail,
  onClose,
}: {
  detail: AdminUserDetail;
  onClose: () => void;
}) {
  const { user, orders } = detail;
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <UserAvatar name={user.name} image={user.image} />
          <div>
            <p className="text-base font-bold text-foreground">{user.name}</p>
            <p className="text-sm text-muted">{user.email}</p>
            <p className="mt-1 text-xs text-muted">
              Role: <span className="font-semibold capitalize">{user.role}</span>
              {" - "}Seller status:{" "}
              <span className="font-semibold">
                {user.sellerStatus ?? "not a seller"}
              </span>
            </p>
          </div>
        </div>
        <Button variant="outline" size="sm" onClick={onClose}>
          <X className="h-4 w-4" aria-hidden="true" />
          Close
        </Button>
      </div>

      <dl className="grid gap-3 rounded-2xl border border-border bg-card-muted/40 p-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <dt className="text-xs font-semibold uppercase tracking-wider text-muted">
            Account ID
          </dt>
          <dd className="mt-1 break-all font-mono text-xs text-foreground">
            {user.id}
          </dd>
        </div>
        <div>
          <dt className="flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-muted">
            <Phone className="h-3.5 w-3.5" aria-hidden="true" />
            Phone
          </dt>
          <dd className="mt-1 text-foreground">{user.phone ?? "Not provided"}</dd>
        </div>
        <div>
          <dt className="flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-muted">
            <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
            Address
          </dt>
          <dd className="mt-1 break-words text-foreground">
            {user.address ?? "Not provided"}
          </dd>
        </div>
        <div>
          <dt className="text-xs font-semibold uppercase tracking-wider text-muted">
            Joined
          </dt>
          <dd className="mt-1 text-foreground">{formatDate(user.createdAt)}</dd>
        </div>
        <div>
          <dt className="text-xs font-semibold uppercase tracking-wider text-muted">
            Seller trust
          </dt>
          <dd className="mt-1 text-foreground">
            {user.ratingCount > 0
              ? `${user.ratingAverage.toFixed(1)} / 5 from ${user.ratingCount} ${user.ratingCount === 1 ? "review" : "reviews"}`
              : "No reviews yet"}
          </dd>
        </div>
        <div>
          <dt className="text-xs font-semibold uppercase tracking-wider text-muted">
            Account status
          </dt>
          <dd className="mt-1 text-foreground">
            {user.isBanned ? "Banned" : "Active"}
            {user.isSuspended ? " - Suspended" : ""}
          </dd>
        </div>
        {user.businessName || user.businessDescription ? (
          <div className="sm:col-span-2 lg:col-span-3">
            <dt className="text-xs font-semibold uppercase tracking-wider text-muted">
              Business profile
            </dt>
            <dd className="mt-1 text-foreground">
              {user.businessName ?? "Unnamed business"}
              {user.businessDescription ? (
                <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-muted">
                  {user.businessDescription}
                </p>
              ) : null}
            </dd>
          </div>
        ) : null}
      </dl>

      <div>
        <h3 className="text-sm font-bold text-foreground">
          Recent orders ({orders.length})
        </h3>
        {orders.length === 0 ? (
          <p className="mt-2 rounded-2xl border border-dashed border-border p-4 text-sm text-muted">
            This user has not placed any orders yet.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-border rounded-2xl border border-border">
            {orders.map((order) => (
              <li
                key={order.id}
                className="flex flex-wrap items-center justify-between gap-3 p-3 text-sm"
              >
                <div className="min-w-0">
                  <Link
                    href={`/dashboard/admin/orders/${order.id}`}
                    className="font-semibold text-primary underline-offset-4 hover:underline"
                  >
                    Order #{order.orderNumber}
                  </Link>
                  <p className="mt-0.5 truncate text-xs text-muted">
                    {order.itemSnapshot.title} - {formatDate(order.createdAt)}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <OrderStatusBadge status={order.status} />
                  <span className="font-semibold text-foreground">
                    {formatBdt(order.amount)}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
