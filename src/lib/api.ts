import { API_URL } from "@/lib/auth-client";

export interface ApiErrorDetail {
  field: string;
  message: string;
}

export interface ApiSuccessEnvelope<T, M = undefined> {
  success: true;
  message: string;
  data: T;
  meta?: M;
}

interface ApiFailureEnvelope {
  success: false;
  error: {
    code: string;
    message: string;
    details?: ApiErrorDetail[];
  };
}

export class ApiClientError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: ApiErrorDetail[];

  constructor(
    status: number,
    code: string,
    message: string,
    details?: ApiErrorDetail[]
  ) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

interface CachedToken {
  token: string;
  /** Unix epoch milliseconds at which the JWT expires. */
  expiresAt: number;
}

const TOKEN_REFRESH_BUFFER_MS = 30_000;
let cachedToken: CachedToken | null = null;

export function clearAccessTokenCache(): void {
  cachedToken = null;
}

function getJwtExpiryMs(token: string): number {
  try {
    const segment = token.split(".")[1];
    if (!segment) return 0;
    const normalized = segment.replace(/-/g, "+").replace(/_/g, "/");
    const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "=");
    const payload = JSON.parse(atob(padded)) as { exp?: unknown };
    return typeof payload.exp === "number" ? payload.exp * 1000 : 0;
  } catch {
    return 0;
  }
}

async function fetchAccessToken(forceRefresh = false): Promise<string | null> {
  if (
    !forceRefresh &&
    cachedToken &&
    cachedToken.expiresAt - TOKEN_REFRESH_BUFFER_MS > Date.now()
  ) {
    return cachedToken.token;
  }

  try {
    const response = await fetch(`${API_URL}/api/auth/token`, {
      method: "GET",
      credentials: "include",
      cache: "no-store",
      headers: { Accept: "application/json" },
    });

    if (!response.ok) {
      cachedToken = null;
      return null;
    }

    const payload = (await response.json()) as { token?: unknown };
    if (typeof payload.token !== "string" || payload.token.length === 0) {
      cachedToken = null;
      return null;
    }

    const expiresAt = getJwtExpiryMs(payload.token);
    cachedToken = {
      token: payload.token,
      expiresAt: expiresAt > 0 ? expiresAt : Date.now() + 5 * 60_000,
    };
    return payload.token;
  } catch {
    cachedToken = null;
    return null;
  }
}

export interface ApiFetchOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  /** Set to false for public endpoints (defaults to true). */
  authenticated?: boolean;
  /**
   * When `authenticated` is true, send a JWT if a session exists but allow
   * anonymous requests instead of failing with 401 when no token is available.
   */
  optionalAuth?: boolean;
}

async function parseEnvelope(response: Response): Promise<unknown> {
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return null;
  try {
    return await response.json();
  } catch {
    return null;
  }
}

/**
 * Typed fetch wrapper for the Express API. Attaches a Better Auth JWT
 * (cached in memory until 30s before expiry) and retries once on 401 by
 * forcing a fresh token fetch.
 */
export async function apiFetch<T, M = undefined>(
  path: string,
  options: ApiFetchOptions = {}
): Promise<ApiSuccessEnvelope<T, M>> {
  const { body, authenticated = true, optionalAuth = false, headers, ...init } = options;
  const url = path.startsWith("http") ? path : `${API_URL}${path}`;

  async function runRequest(token: string | null): Promise<Response> {
    const requestHeaders = new Headers(headers);
    requestHeaders.set("Accept", "application/json");
    const isFormData = typeof FormData !== "undefined" && body instanceof FormData;
    if (body !== undefined && !isFormData) {
      requestHeaders.set("Content-Type", "application/json");
    }
    if (token) {
      requestHeaders.set("Authorization", `Bearer ${token}`);
    }

    return fetch(url, {
      ...init,
      method: init.method ?? (body !== undefined ? "POST" : "GET"),
      headers: requestHeaders,
      credentials: "include",
      cache: "no-store",
      body:
        body === undefined
          ? undefined
          : isFormData
            ? (body as FormData)
            : JSON.stringify(body),
    });
  }

  let token: string | null = null;
  if (authenticated) {
    token = await fetchAccessToken();
    if (!token && !optionalAuth) {
      throw new ApiClientError(
        401,
        "UNAUTHORIZED",
        "Your session has expired. Please sign in again."
      );
    }
  }

  let response = await runRequest(token);

  if (response.status === 401 && authenticated) {
    clearAccessTokenCache();
    token = await fetchAccessToken(true);
    if (token) {
      response = await runRequest(token);
    }
  }

  const payload = await parseEnvelope(response);

  if (!response.ok) {
    if (response.status === 401) clearAccessTokenCache();
    const error = (payload as ApiFailureEnvelope | null)?.error;
    throw new ApiClientError(
      response.status,
      error?.code ?? "REQUEST_FAILED",
      error?.message ?? "Something went wrong. Please try again.",
      error?.details
    );
  }

  if (
    !payload ||
    typeof payload !== "object" ||
    (payload as { success?: unknown }).success !== true
  ) {
    throw new ApiClientError(
      500,
      "INVALID_RESPONSE",
      "Received an unexpected response from the server."
    );
  }

  return payload as ApiSuccessEnvelope<T, M>;
}
