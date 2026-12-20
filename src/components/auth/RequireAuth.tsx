"use client";

import {
  createContext,
  useContext,
  useEffect,
  type ReactNode,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { clearAccessTokenCache } from "@/lib/api";
import { useProfile } from "@/hooks/use-profile";
import { LoadingPanel } from "@/components/ui/loading-panel";
import type { Role, UserProfile } from "@/types";

interface RequireAuthProps {
  children: ReactNode;
  /** When provided, only users whose LIVE role is in this list may view the page. */
  roles?: Role[];
  /** Blocks non-sellers and pending/rejected/suspended sellers. */
  requireApprovedSeller?: boolean;
}

interface AuthProfileContextValue {
  profile: UserProfile;
  refresh: () => Promise<void>;
}

const AuthProfileContext = createContext<AuthProfileContextValue | null>(null);

/**
 * Access the live profile loaded by the nearest `<RequireAuth>` guard.
 */
export function useAuthProfile(): AuthProfileContextValue {
  const context = useContext(AuthProfileContext);
  if (!context) {
    throw new Error("useAuthProfile must be used inside <RequireAuth>");
  }
  return context;
}

export function RequireAuth({
  children,
  roles,
  requireApprovedSeller = false,
}: RequireAuthProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const hasSession = Boolean(session?.user);
  const { profile, loading: profileLoading, error, refresh } = useProfile(hasSession);

  const loginUrl = `/login?redirect=${encodeURIComponent(pathname || "/dashboard")}`;

  useEffect(() => {
    if (sessionPending) return;

    if (!hasSession) {
      router.replace(loginUrl);
      return;
    }

    if (profileLoading || !profile) {
      if (error?.status === 403 && error.code === "ACCOUNT_BANNED") {
        clearAccessTokenCache();
        void authClient.signOut().finally(() => router.replace("/login?error=banned"));
      } else if (error?.status === 401) {
        clearAccessTokenCache();
        router.replace(loginUrl);
      }
      return;
    }

    if (roles && !roles.includes(profile.role)) {
      router.replace("/unauthorized");
      return;
    }

    if (requireApprovedSeller) {
      if (profile.role !== "seller") {
        router.replace("/unauthorized");
        return;
      }
      if (profile.sellerStatus !== "approved" || profile.isSuspended) {
        router.replace("/dashboard/seller/status");
      }
    }
  }, [
    sessionPending,
    hasSession,
    profile,
    profileLoading,
    error,
    roles,
    requireApprovedSeller,
    router,
    loginUrl,
  ]);

  if (sessionPending || (hasSession && profileLoading && !error)) {
    return <LoadingPanel label="Checking your account access…" withSkeleton />;
  }

  if (!hasSession || !profile) {
    // Redirecting to login or handling a banned/expired account.
    return <LoadingPanel label="Redirecting…" />;
  }

  if (roles && !roles.includes(profile.role)) {
    return <LoadingPanel label="Redirecting…" />;
  }

  if (
    requireApprovedSeller &&
    (profile.role !== "seller" ||
      profile.sellerStatus !== "approved" ||
      profile.isSuspended)
  ) {
    return <LoadingPanel label="Redirecting…" />;
  }

  return (
    <AuthProfileContext.Provider value={{ profile, refresh }}>
      {children}
    </AuthProfileContext.Provider>
  );
}
