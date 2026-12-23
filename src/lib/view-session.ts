const VIEW_SESSION_KEY = "bechedaw:listing-view-session";

let memorySessionId: string | null = null;

function createSessionId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `view-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

/**
 * Stable id for this browser tab session so the server can deduplicate listing
 * views across reloads. Falls back to an in-memory id if storage is blocked.
 * Returns `null` during SSR.
 */
export function getViewSessionId(): string | null {
  if (typeof window === "undefined") return null;

  try {
    const existing = window.sessionStorage.getItem(VIEW_SESSION_KEY);
    if (existing && existing.trim().length > 0) return existing;
    const created = createSessionId();
    window.sessionStorage.setItem(VIEW_SESSION_KEY, created);
    return created;
  } catch {
    if (!memorySessionId) memorySessionId = createSessionId();
    return memorySessionId;
  }
}
