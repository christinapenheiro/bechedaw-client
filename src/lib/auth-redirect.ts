import { sanitizeRedirect } from "@/lib/utils";

export type AuthRole = "admin" | "seller" | "user";

export function normalizeAuthRole(role: string | null | undefined): AuthRole {
  if (role === "admin" || role === "seller") return role;
  return "user";
}

export function dashboardHomeForRole(
  role: string | null | undefined
): string {
  const normalized = normalizeAuthRole(role);
  return `/dashboard/${normalized}`;
}

function isPathOrChild(pathname: string, base: string): boolean {
  return pathname === base || pathname.startsWith(`${base}/`);
}

/**
 * Resolves a post-auth destination while preventing redirects into another
 * role's dashboard (for example a stale `?redirect=/dashboard/admin` left
 * over from an admin session before logging in as a buyer).
 */
export function resolvePostAuthRedirect(
  role: string | null | undefined,
  redirectTo: string | null | undefined,
  home = dashboardHomeForRole(role)
): string {
  const normalizedRole = normalizeAuthRole(role);
  const destination = sanitizeRedirect(redirectTo, home);
  const pathname = destination.split(/[?#]/)[0] ?? "";

  if (
    isPathOrChild(pathname, "/login") ||
    isPathOrChild(pathname, "/register") ||
    isPathOrChild(pathname, "/unauthorized")
  ) {
    return home;
  }

  if (isPathOrChild(pathname, "/dashboard/admin")) {
    return normalizedRole === "admin" ? destination : home;
  }
  if (isPathOrChild(pathname, "/dashboard/seller")) {
    return normalizedRole === "seller" ? destination : home;
  }
  if (isPathOrChild(pathname, "/dashboard/user")) {
    return normalizedRole === "admin" ? home : destination;
  }
  if (isPathOrChild(pathname, "/checkout")) {
    return normalizedRole === "admin" ? home : destination;
  }

  return destination;
}
