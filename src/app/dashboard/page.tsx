"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { clearAccessTokenCache } from "@/lib/api";
import { useProfile } from "@/hooks/use-profile";
import { LoadingPanel } from "@/components/ui/loading-panel";

export default function DashboardIndexPage() {
  const router = useRouter();
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const hasSession = Boolean(session?.user);
  const { profile, loading, error } = useProfile(hasSession);

  useEffect(() => {
    if (sessionPending) return;

    if (!hasSession) {
      router.replace("/login?redirect=%2Fdashboard");
      return;
    }

    if (loading) return;

    if (error || !profile) {
      if (error?.status === 403 && error.code === "ACCOUNT_BANNED") {
        clearAccessTokenCache();
        void authClient.signOut().finally(() => router.replace("/login?error=banned"));
        return;
      }
      clearAccessTokenCache();
      router.replace("/login?redirect=%2Fdashboard");
      return;
    }

    if (profile.role === "admin") {
      router.replace("/dashboard/admin");
    } else if (profile.role === "seller") {
      if (profile.sellerStatus !== "approved" || profile.isSuspended) {
        router.replace("/dashboard/seller/status");
      } else {
        router.replace("/dashboard/seller");
      }
    } else {
      router.replace("/dashboard/user");
    }
  }, [sessionPending, hasSession, loading, error, profile, router]);

  return <LoadingPanel label="Opening your dashboard…" withSkeleton />;
}
