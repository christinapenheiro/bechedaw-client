"use client";

import type { MouseEvent } from "react";
import { Heart, Loader2 } from "lucide-react";
import { useWishlist } from "@/components/wishlist/WishlistProvider";
import { cn } from "@/lib/utils";

interface WishlistToggleButtonProps {
  listingId: string;
  listingTitle: string;
  variant?: "icon" | "full";
  className?: string;
}

export function WishlistToggleButton({
  listingId,
  listingTitle,
  variant = "icon",
  className,
}: WishlistToggleButtonProps) {
  const { ready, isSessionPending, role, isSaved, isPending, toggle } =
    useWishlist();

  if (isSessionPending || role === "admin") return null;

  const saved = ready && isSaved(listingId);
  const pending = isPending(listingId);
  const disabled = !ready || pending;

  function handleClick(event: MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.stopPropagation();
    if (disabled) return;
    void toggle(listingId);
  }

  if (variant === "icon") {
    return (
      <button
        type="button"
        onClick={handleClick}
        disabled={disabled}
        aria-pressed={saved}
        aria-label={
          saved
            ? `Remove ${listingTitle} from wishlist`
            : `Save ${listingTitle} to wishlist`
        }
        title={saved ? "Remove from wishlist" : "Save to wishlist"}
        className={cn(
          "inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/80 bg-white/95 text-stone-700 shadow-sm backdrop-blur transition hover:scale-105 hover:text-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25 disabled:cursor-not-allowed disabled:opacity-70",
          saved && "text-rose-600 hover:text-rose-700",
          className
        )}
      >
        {pending ? (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        ) : (
          <Heart
            className={cn("h-4 w-4", saved && "fill-current")}
            aria-hidden="true"
          />
        )}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={disabled}
      aria-pressed={saved}
      aria-label={
        saved
          ? `Remove ${listingTitle} from wishlist`
          : `Save ${listingTitle} to wishlist`
      }
      className={cn(
        "inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-border bg-card px-5 text-sm font-semibold text-foreground shadow-sm transition-colors hover:bg-card-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25 disabled:cursor-not-allowed disabled:opacity-70",
        saved && "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100",
        className
      )}
    >
      {pending ? (
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
      ) : (
        <Heart
          className={cn("h-4 w-4", saved && "fill-current")}
          aria-hidden="true"
        />
      )}
      {saved ? "Saved to Wishlist" : "Save to Wishlist"}
    </button>
  );
}
