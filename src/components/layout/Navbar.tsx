"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import {
  ChevronDown,
  Heart,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareQuote,
  Package,
  Search,
  ShieldCheck,
  ShoppingBag,
  Store,
  Truck,
  UserRound,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";
import { clearAccessTokenCache } from "@/lib/api";
import { cn, getInitials } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/ui/logo";
import { NotificationBell } from "@/components/layout/NotificationBell";
import type { Role } from "@/types";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/browse", label: "Browse Listings" },
  { href: "/categories", label: "Categories" },
  { href: "/about", label: "About Us" },
  { href: "/contact", label: "Contact" },
] as const;

function resolveRole(value: unknown): Role {
  return value === "admin" || value === "seller" ? value : "user";
}

function dashboardPath(role: Role): string {
  return `/dashboard/${role}`;
}

export function Navbar() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const user = session?.user;
  const role = resolveRole(user?.role);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [query, setQuery] = useState("");
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;

    function handlePointerDown(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setMenuOpen(false);
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = query.trim();
    setMobileOpen(false);
    router.push(trimmed ? `/browse?q=${encodeURIComponent(trimmed)}` : "/browse");
  }

  async function handleSignOut() {
    setSigningOut(true);
    try {
      const { error } = await authClient.signOut();
      if (error) {
        toast.error(error.message ?? "Could not sign out. Please try again.");
        return;
      }
      clearAccessTokenCache();
      setMenuOpen(false);
      setMobileOpen(false);
      // Full navigation clears client session state immediately so a mounted
      // route guard cannot redirect the login page back to the old role's
      // dashboard while sign-out is completing.
      window.location.replace("/");
    } catch {
      toast.error("Could not sign out. Please try again.");
    } finally {
      setSigningOut(false);
    }
  }

  const profilePath = `/dashboard/${role}/profile`;
  const ordersPath = "/dashboard/user/orders";
  const reviewsPath = "/dashboard/user/reviews";
  const wishlistPath = "/dashboard/user/wishlist";
  const listingsPath = "/dashboard/seller/listings";
  const salesPath = "/dashboard/seller/sales";
  const purchasesPath = "/dashboard/seller/purchases";

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/85">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6 lg:px-8">
        <Logo className="shrink-0" />

        <nav aria-label="Main navigation" className="hidden items-center gap-1 lg:flex">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-lg px-3 py-2 text-sm font-medium text-stone-600 transition-colors hover:bg-card-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <form
          role="search"
          onSubmit={handleSearchSubmit}
          className="ml-auto hidden min-w-0 flex-1 items-center md:flex md:max-w-xs"
        >
          <label htmlFor="navbar-search" className="sr-only">
            Search listings
          </label>
          <div className="relative w-full">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <input
              id="navbar-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search pre-owned items…"
              className="h-10 w-full rounded-full border border-border bg-card-muted/60 pl-9 pr-3 text-sm text-foreground placeholder:text-muted/80 focus-visible:border-primary focus-visible:bg-card focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/15"
            />
          </div>
        </form>

        <div className="ml-auto flex items-center gap-2 md:ml-0">
          {isPending ? (
            <span
              className="h-9 w-24 animate-pulse rounded-xl bg-card-muted"
              aria-label="Checking session"
            />
          ) : user ? (
            <>
              <NotificationBell role={role} className="hidden sm:block" />
              <div className="relative hidden sm:block" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((open) => !open)}
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                className="flex items-center gap-2 rounded-xl border border-border bg-card px-2 py-1.5 text-sm font-medium text-foreground transition-colors hover:bg-card-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
              >
                <Avatar name={user.name} image={user.image} />
                <span className="hidden max-w-28 truncate xl:inline">
                  {user.name.split(" ")[0]}
                </span>
                <ChevronDown
                  className={cn("h-4 w-4 text-muted transition-transform", menuOpen && "rotate-180")}
                  aria-hidden="true"
                />
              </button>

              {menuOpen ? (
                <div
                  role="menu"
                  aria-label="Account menu"
                  className="absolute right-0 mt-2 w-64 overflow-hidden rounded-2xl border border-border bg-card shadow-lg shadow-stone-900/10"
                >
                  <div className="border-b border-border px-4 py-3">
                    <p className="truncate text-sm font-semibold text-foreground">{user.name}</p>
                    <p className="truncate text-xs text-muted">{user.email}</p>
                    <p className="mt-2 inline-flex items-center rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-primary">
                      {role}
                    </p>
                  </div>
                  <div className="p-1.5">
                    <MenuLink
                      href={dashboardPath(role)}
                      icon={<LayoutDashboard className="h-4 w-4" aria-hidden="true" />}
                      label="Dashboard"
                      onSelect={() => setMenuOpen(false)}
                    />
                    {role === "seller" ? (
                      <>
                        <MenuLink
                          href={listingsPath}
                          icon={<Package className="h-4 w-4" aria-hidden="true" />}
                          label="My Listings"
                          onSelect={() => setMenuOpen(false)}
                        />
                        <MenuLink
                          href={salesPath}
                          icon={<Truck className="h-4 w-4" aria-hidden="true" />}
                          label="My Sales"
                          onSelect={() => setMenuOpen(false)}
                        />
                        <MenuLink
                          href={purchasesPath}
                          icon={<ShoppingBag className="h-4 w-4" aria-hidden="true" />}
                          label="My Purchases"
                          onSelect={() => setMenuOpen(false)}
                        />
                      </>
                    ) : null}
                    {role !== "admin" ? (
                      <>
                        <MenuLink
                          href={wishlistPath}
                          icon={<Heart className="h-4 w-4" aria-hidden="true" />}
                          label="My Wishlist"
                          onSelect={() => setMenuOpen(false)}
                        />
                        <MenuLink
                          href={ordersPath}
                          icon={<Package className="h-4 w-4" aria-hidden="true" />}
                          label="My Orders"
                          onSelect={() => setMenuOpen(false)}
                        />
                        <MenuLink
                          href={reviewsPath}
                          icon={<MessageSquareQuote className="h-4 w-4" aria-hidden="true" />}
                          label="My Reviews"
                          onSelect={() => setMenuOpen(false)}
                        />
                      </>
                    ) : null}
                    {role === "user" ? (
                      <MenuLink
                        href="/dashboard/user/become-seller"
                        icon={<Store className="h-4 w-4" aria-hidden="true" />}
                        label="Become a Seller"
                        onSelect={() => setMenuOpen(false)}
                      />
                    ) : null}
                    <MenuLink
                      href={profilePath}
                      icon={<UserRound className="h-4 w-4" aria-hidden="true" />}
                      label="Profile Settings"
                      onSelect={() => setMenuOpen(false)}
                    />
                    {role === "admin" ? (
                      <div className="mx-2 my-1.5 flex items-center gap-1.5 rounded-lg bg-card-muted px-2 py-1.5 text-[11px] font-medium text-muted">
                        <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        Admin account
                      </div>
                    ) : null}
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => void handleSignOut()}
                      disabled={signingOut}
                      className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm font-medium text-danger transition-colors hover:bg-red-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-danger/20 disabled:opacity-60"
                    >
                      <LogOut className="h-4 w-4" aria-hidden="true" />
                      {signingOut ? "Signing out…" : "Logout"}
                    </button>
                  </div>
                </div>
              ) : null}
              </div>
            </>
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <Link
                href="/login"
                className="inline-flex h-10 items-center justify-center rounded-xl border border-border bg-card px-4 text-sm font-semibold text-foreground transition-colors hover:bg-card-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
              >
                Login
              </Link>
              <Link
                href="/register"
                className="inline-flex h-10 items-center justify-center rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/30"
              >
                Register
              </Link>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((open) => !open)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-card text-foreground transition-colors hover:bg-card-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25 lg:hidden"
          >
            {mobileOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {mobileOpen ? (
        <div
          id="mobile-nav"
          className="border-t border-border bg-card lg:hidden"
        >
          <div className="mx-auto max-w-7xl space-y-4 px-4 py-4 sm:px-6">
            <form role="search" onSubmit={handleSearchSubmit}>
              <label htmlFor="mobile-search" className="sr-only">
                Search listings
              </label>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                  aria-hidden="true"
                />
                <input
                  id="mobile-search"
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search pre-owned items…"
                  className="h-11 w-full rounded-xl border border-border bg-card-muted/60 pl-9 pr-3 text-sm focus-visible:border-primary focus-visible:bg-card focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/15"
                />
              </div>
            </form>

            <nav aria-label="Mobile navigation" className="grid gap-1">
              {NAV_LINKS.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg px-3 py-2.5 text-sm font-medium text-stone-700 transition-colors hover:bg-card-muted hover:text-foreground"
                >
                  {link.label}
                </Link>
              ))}
            </nav>

            <div className="border-t border-border pt-3">
              {user ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <Avatar name={user.name} image={user.image} />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{user.name}</p>
                      <p className="truncate text-xs text-muted">{user.email}</p>
                    </div>
                  </div>
                  <div className="grid gap-1">
                    <MenuLink
                      href={dashboardPath(role)}
                      icon={<LayoutDashboard className="h-4 w-4" aria-hidden="true" />}
                      label="Dashboard"
                      onSelect={() => setMobileOpen(false)}
                    />
                    <NotificationBell
                      role={role}
                      variant="inline"
                      onNavigate={() => setMobileOpen(false)}
                    />
                    {role === "seller" ? (
                      <>
                        <MenuLink
                          href={listingsPath}
                          icon={<Package className="h-4 w-4" aria-hidden="true" />}
                          label="My Listings"
                          onSelect={() => setMobileOpen(false)}
                        />
                        <MenuLink
                          href={salesPath}
                          icon={<Truck className="h-4 w-4" aria-hidden="true" />}
                          label="My Sales"
                          onSelect={() => setMobileOpen(false)}
                        />
                        <MenuLink
                          href={purchasesPath}
                          icon={<ShoppingBag className="h-4 w-4" aria-hidden="true" />}
                          label="My Purchases"
                          onSelect={() => setMobileOpen(false)}
                        />
                      </>
                    ) : null}
                    {role !== "admin" ? (
                      <>
                        <MenuLink
                          href={wishlistPath}
                          icon={<Heart className="h-4 w-4" aria-hidden="true" />}
                          label="My Wishlist"
                          onSelect={() => setMobileOpen(false)}
                        />
                        <MenuLink
                          href={ordersPath}
                          icon={<Package className="h-4 w-4" aria-hidden="true" />}
                          label="My Orders"
                          onSelect={() => setMobileOpen(false)}
                        />
                        <MenuLink
                          href={reviewsPath}
                          icon={<MessageSquareQuote className="h-4 w-4" aria-hidden="true" />}
                          label="My Reviews"
                          onSelect={() => setMobileOpen(false)}
                        />
                      </>
                    ) : null}
                    {role === "user" ? (
                      <MenuLink
                        href="/dashboard/user/become-seller"
                        icon={<Store className="h-4 w-4" aria-hidden="true" />}
                        label="Become a Seller"
                        onSelect={() => setMobileOpen(false)}
                      />
                    ) : null}
                    <MenuLink
                      href={profilePath}
                      icon={<UserRound className="h-4 w-4" aria-hidden="true" />}
                      label="Profile Settings"
                      onSelect={() => setMobileOpen(false)}
                    />
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full justify-center text-danger"
                    loading={signingOut}
                    onClick={() => void handleSignOut()}
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    Logout
                  </Button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    href="/login"
                    onClick={() => setMobileOpen(false)}
                    className="inline-flex h-11 items-center justify-center rounded-xl border border-border bg-card text-sm font-semibold text-foreground transition-colors hover:bg-card-muted"
                  >
                    Login
                  </Link>
                  <Link
                    href="/register"
                    onClick={() => setMobileOpen(false)}
                    className="inline-flex h-11 items-center justify-center rounded-xl bg-primary text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary-hover"
                  >
                    Register
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </header>
  );
}

function Avatar({ name, image }: { name: string; image?: string | null }) {
  if (image) {
    return (
      <span
        role="img"
        aria-label={`${name} avatar`}
        className="h-7 w-7 shrink-0 rounded-full bg-cover bg-center ring-1 ring-border"
        style={{ backgroundImage: `url("${image.replace(/"/g, "%22")}")` }}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary"
    >
      {getInitials(name)}
    </span>
  );
}

function MenuLink({
  href,
  icon,
  label,
  onSelect,
}: {
  href: string;
  icon: ReactNode;
  label: string;
  onSelect: () => void;
}) {
  return (
    <Link
      href={href}
      role="menuitem"
      onClick={onSelect}
      className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium text-stone-700 transition-colors hover:bg-card-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20"
    >
      {icon}
      {label}
    </Link>
  );
}
