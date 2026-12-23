"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ApiClientError } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import {
  addWishlistItem,
  fetchMyWishlist,
  removeWishlistItem,
} from "@/services/users";
import type { Role } from "@/types";

interface WishlistContextValue {
  /** True once the session and the signed-in user's wishlist ids are resolved. */
  ready: boolean;
  isSessionPending: boolean;
  role: Role | null;
  /** Visible saved listing ids for the current buyer/seller. */
  savedIds: ReadonlySet<string>;
  /** Number of visible saved items, or null while still loading. */
  count: number | null;
  isSaved: (listingId: string) => boolean;
  isPending: (listingId: string) => boolean;
  toggle: (listingId: string) => Promise<boolean | null>;
  remove: (listingId: string) => Promise<boolean>;
}

const WishlistContext = createContext<WishlistContextValue | null>(null);

export function useWishlist(): WishlistContextValue {
  const context = useContext(WishlistContext);
  if (!context) {
    throw new Error("useWishlist must be used inside <WishlistProvider>");
  }
  return context;
}

function resolveRole(value: unknown): Role {
  if (value === "admin" || value === "seller") return value;
  return "user";
}

async function loadAllWishlistIds(): Promise<string[]> {
  const ids = new Set<string>();
  let page = 1;

  for (;;) {
    const response = await fetchMyWishlist({ page, limit: 50 });
    for (const item of response.data) ids.add(item.id);
    const totalPages = response.meta?.totalPages ?? 0;
    if (page >= totalPages) break;
    page += 1;
  }

  return [...ids];
}

function describeError(error: unknown, fallback: string): string {
  return error instanceof ApiClientError ? error.message : fallback;
}

export function WishlistProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { data: session, isPending: isSessionPending } = authClient.useSession();
  const user = session?.user ?? null;
  const userId = user?.id ?? null;
  const role: Role | null = user ? resolveRole(user.role) : null;
  const canSave = Boolean(userId) && (role === "user" || role === "seller");

  const [savedIds, setSavedIds] = useState<Set<string>>(() => new Set());
  const [loadedForUser, setLoadedForUser] = useState<string | null>(null);
  const [pendingIds, setPendingIds] = useState<Set<string>>(() => new Set());
  const inFlightRef = useRef<Set<string>>(new Set());

  const loaded = canSave && loadedForUser === userId;
  const ready = !isSessionPending && (!canSave || loaded);

  useEffect(() => {
    if (isSessionPending || !canSave || !userId) return;

    let cancelled = false;

    async function load(): Promise<void> {
      try {
        const ids = await loadAllWishlistIds();
        if (cancelled) return;
        setSavedIds(new Set(ids));
        setLoadedForUser(userId);
      } catch {
        if (cancelled) return;
        // Wishlist controls degrade gracefully; the list page shows its own error.
        setLoadedForUser(userId);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [isSessionPending, canSave, userId]);

  const redirectToLogin = useCallback(() => {
    const current =
      typeof window !== "undefined"
        ? `${window.location.pathname}${window.location.search}`
        : "/";
    router.push(`/login?redirect=${encodeURIComponent(current)}`);
  }, [router]);

  const setPending = useCallback((listingId: string, pending: boolean) => {
    setPendingIds((previous) => {
      const next = new Set(previous);
      if (pending) next.add(listingId);
      else next.delete(listingId);
      return next;
    });
  }, []);

  const toggle = useCallback(
    async (listingId: string): Promise<boolean | null> => {
      if (!userId) {
        toast.info("Sign in to save items to your wishlist.");
        redirectToLogin();
        return null;
      }
      if (!canSave) {
        toast.error("Only buyer and seller accounts can use the wishlist.");
        return null;
      }
      if (!loaded || inFlightRef.current.has(listingId)) return null;

      const currentlySaved = savedIds.has(listingId);
      inFlightRef.current.add(listingId);
      setPending(listingId, true);
      setSavedIds((previous) => {
        const next = new Set(previous);
        if (currentlySaved) next.delete(listingId);
        else next.add(listingId);
        return next;
      });

      try {
        if (currentlySaved) {
          await removeWishlistItem(listingId);
          toast.success("Removed from wishlist.");
        } else {
          await addWishlistItem(listingId);
          toast.success("Saved to wishlist.");
        }
        return !currentlySaved;
      } catch (error) {
        setSavedIds((previous) => {
          const next = new Set(previous);
          if (currentlySaved) next.add(listingId);
          else next.delete(listingId);
          return next;
        });
        if (error instanceof ApiClientError && error.status === 401) {
          toast.error("Your session expired. Please sign in again.");
          redirectToLogin();
        } else {
          toast.error(
            describeError(error, "Could not update your wishlist. Please try again.")
          );
        }
        return null;
      } finally {
        inFlightRef.current.delete(listingId);
        setPending(listingId, false);
      }
    },
    [userId, canSave, loaded, savedIds, redirectToLogin, setPending]
  );

  const remove = useCallback(
    async (listingId: string): Promise<boolean> => {
      if (!userId || !canSave || !loaded) return false;
      if (inFlightRef.current.has(listingId)) return false;

      inFlightRef.current.add(listingId);
      setPending(listingId, true);

      try {
        await removeWishlistItem(listingId);
        setSavedIds((previous) => {
          const next = new Set(previous);
          next.delete(listingId);
          return next;
        });
        toast.success("Removed from wishlist.");
        return true;
      } catch (error) {
        if (error instanceof ApiClientError && error.status === 401) {
          toast.error("Your session expired. Please sign in again.");
          redirectToLogin();
        } else {
          toast.error(
            describeError(error, "Could not remove the item. Please try again.")
          );
        }
        return false;
      } finally {
        inFlightRef.current.delete(listingId);
        setPending(listingId, false);
      }
    },
    [userId, canSave, loaded, redirectToLogin, setPending]
  );

  return (
    <WishlistContext.Provider
      value={{
        ready,
        isSessionPending,
        role,
        savedIds,
        count: loaded ? savedIds.size : null,
        isSaved: (listingId) => loaded && savedIds.has(listingId),
        isPending: (listingId) => pendingIds.has(listingId),
        toggle,
        remove,
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
}
