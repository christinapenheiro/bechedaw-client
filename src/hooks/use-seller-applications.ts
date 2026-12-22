"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ApiClientError } from "@/lib/api";
import { fetchMySellerApplications } from "@/services/seller-applications";
import type { MySellerApplications } from "@/types";

export interface UseSellerApplicationsResult {
  data: MySellerApplications | null;
  loading: boolean;
  error: ApiClientError | null;
  refresh: () => Promise<void>;
}

/**
 * Loads the signed-in user's latest seller application and history.
 */
export function useSellerApplications(enabled = true): UseSellerApplicationsResult {
  const [data, setData] = useState<MySellerApplications | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiClientError | null>(null);
  const requestIdRef = useRef(0);

  const refresh = useCallback(async (): Promise<void> => {
    const requestId = ++requestIdRef.current;
    setLoading(true);
    try {
      const result = await fetchMySellerApplications();
      if (requestId !== requestIdRef.current) return;
      setData(result);
      setError(null);
    } catch (err) {
      if (requestId !== requestIdRef.current) return;
      setError(
        err instanceof ApiClientError
          ? err
          : new ApiClientError(500, "UNKNOWN", "Unable to load your application.")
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
        const result = await fetchMySellerApplications();
        if (cancelled || requestId !== requestIdRef.current) return;
        setData(result);
        setError(null);
      } catch (err) {
        if (cancelled || requestId !== requestIdRef.current) return;
        setError(
          err instanceof ApiClientError
            ? err
            : new ApiClientError(500, "UNKNOWN", "Unable to load your application.")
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

  return { data, loading, error, refresh };
}
