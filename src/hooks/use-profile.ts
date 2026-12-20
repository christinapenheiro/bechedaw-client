"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ApiClientError } from "@/lib/api";
import { fetchMyProfile } from "@/services/users";
import type { UserProfile } from "@/types";

export interface UseProfileResult {
  profile: UserProfile | null;
  loading: boolean;
  error: ApiClientError | null;
  refresh: () => Promise<void>;
}

/**
 * Loads the live profile from `GET /api/v1/users/me`. Used by route guards so
 * that role/sellerStatus/ban changes take effect without relying on JWT claims.
 */
export function useProfile(enabled = true): UseProfileResult {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiClientError | null>(null);
  const requestIdRef = useRef(0);

  const refresh = useCallback(async (): Promise<void> => {
    const requestId = ++requestIdRef.current;
    setLoading(true);
    try {
      const result = await fetchMyProfile();
      if (requestId !== requestIdRef.current) return;
      setProfile(result);
      setError(null);
    } catch (err) {
      if (requestId !== requestIdRef.current) return;
      setProfile(null);
      setError(
        err instanceof ApiClientError
          ? err
          : new ApiClientError(500, "UNKNOWN", "Unable to load your profile.")
      );
    } finally {
      if (requestId === requestIdRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const requestId = ++requestIdRef.current;
    let cancelled = false;

    async function load(): Promise<void> {
      try {
        const result = await fetchMyProfile();
        if (cancelled || requestId !== requestIdRef.current) return;
        setProfile(result);
        setError(null);
      } catch (err) {
        if (cancelled || requestId !== requestIdRef.current) return;
        setProfile(null);
        setError(
          err instanceof ApiClientError
            ? err
            : new ApiClientError(500, "UNKNOWN", "Unable to load your profile.")
        );
      } finally {
        if (!cancelled && requestId === requestIdRef.current) setLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [enabled]);

  return { profile, loading, error, refresh };
}
