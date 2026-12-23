"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  BadgeCheck,
  CalendarDays,
  Eye,
  MapPin,
  Package,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Star,
  Tag,
  TriangleAlert,
} from "lucide-react";
import { toast } from "sonner";
import { WishlistToggleButton } from "@/components/listings/WishlistToggleButton";
import { Button } from "@/components/ui/button";
import { ApiClientError } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { formatBdt, formatDate, getInitials } from "@/lib/utils";
import { LISTING_CONDITION_LABELS } from "@/schemas/listing";
import { fetchListingDetail, recordListingView } from "@/services/listings";
import type { ListingDetail } from "@/types";

interface DetailResult {
  key: string;
  detail: ListingDetail;
}

interface DetailError {
  key: string;
  error: ApiClientError;
  notFound: boolean;
}

export function ListingDetailSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading listing details"
      className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14"
    >
      <div className="h-4 w-32 animate-pulse rounded-full bg-card-muted" />
      <div className="mt-6 grid gap-8 lg:grid-cols-[1.05fr_0.95fr]">
        <div className="space-y-4">
          <div className="aspect-[4/3] animate-pulse rounded-3xl bg-card-muted" />
          <div className="grid grid-cols-4 gap-3">
            {Array.from({ length: 4 }).map((_, index) => (
              <div
                key={index}
                className="aspect-square animate-pulse rounded-2xl bg-card-muted"
              />
            ))}
          </div>
        </div>
        <div className="space-y-5 rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-7">
          <div className="h-6 w-24 animate-pulse rounded-full bg-card-muted" />
          <div className="h-8 w-4/5 animate-pulse rounded bg-card-muted" />
          <div className="h-10 w-1/2 animate-pulse rounded bg-card-muted" />
          <div className="space-y-2 pt-2">
            <div className="h-4 w-full animate-pulse rounded bg-card-muted" />
            <div className="h-4 w-11/12 animate-pulse rounded bg-card-muted" />
            <div className="h-4 w-2/3 animate-pulse rounded bg-card-muted" />
          </div>
          <div className="flex gap-3 pt-3">
            <div className="h-12 flex-1 animate-pulse rounded-xl bg-card-muted" />
            <div className="h-12 w-32 animate-pulse rounded-xl bg-card-muted" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function ListingDetailView() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const rawId = params?.id;
  const id = Array.isArray(rawId) ? (rawId[0] ?? "") : (rawId ?? "");

  const { data: session } = authClient.useSession();
  const sessionUser = session?.user ?? null;

  const [reloadToken, setReloadToken] = useState(0);
  const [result, setResult] = useState<DetailResult | null>(null);
  const [errorState, setErrorState] = useState<DetailError | null>(null);
  const [selectedImage, setSelectedImage] = useState(0);
  const requestIdRef = useRef(0);

  const currentKey = `${id}|${reloadToken}`;

  useEffect(() => {
    if (!id) return;
    const requestId = ++requestIdRef.current;
    const key = `${id}|${reloadToken}`;
    let cancelled = false;

    async function load(): Promise<void> {
      try {
        const detail = await fetchListingDetail(id);
        if (cancelled || requestId !== requestIdRef.current) return;
        setResult({ key, detail });
        setErrorState(null);
        setSelectedImage(0);

        void recordListingView(id)
          .then((view) => {
            if (cancelled || requestId !== requestIdRef.current) return;
            setResult((previous) =>
              previous && previous.key === key
                ? {
                    ...previous,
                    detail: {
                      ...previous.detail,
                      listing: {
                        ...previous.detail.listing,
                        views: view.views,
                      },
                    },
                  }
                : previous
            );
          })
          .catch(() => {
            // View tracking is best-effort and never blocks the detail page.
          });
      } catch (error) {
        if (cancelled || requestId !== requestIdRef.current) return;
        const apiError =
          error instanceof ApiClientError
            ? error
            : new ApiClientError(
                500,
                "UNKNOWN",
                "Unable to load this listing right now."
              );
        setErrorState({
          key,
          error: apiError,
          notFound: apiError.status === 404 || apiError.status === 400,
        });
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [id, reloadToken]);

  const currentDetail = result?.key === currentKey ? result.detail : null;
  const currentError =
    errorState?.key === currentKey ? errorState : null;
  const loading = !currentDetail && !currentError;

  if (!id || currentError?.notFound) {
    return (
      <section className="mx-auto flex max-w-2xl flex-col items-center px-4 py-20 text-center sm:px-6">
        <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <Package className="h-8 w-8" aria-hidden="true" />
        </span>
        <p className="mt-6 text-xs font-semibold uppercase tracking-wider text-primary">
          Listing unavailable
        </p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-foreground">
          We couldn&apos;t find that listing
        </h1>
        <p className="mt-3 max-w-md text-sm leading-relaxed text-muted">
          This item may have been sold, removed, or is awaiting moderation. Browse
          other approved listings from verified sellers instead.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            href="/browse"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/30"
          >
            Browse listings
          </Link>
          <Link
            href="/"
            className="inline-flex h-11 items-center justify-center rounded-xl border border-border bg-card px-5 text-sm font-semibold text-foreground transition-colors hover:bg-card-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
          >
            Back to home
          </Link>
        </div>
      </section>
    );
  }

  if (loading) return <ListingDetailSkeleton />;

  if (currentError) {
    return (
      <section className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
        <div className="rounded-3xl border border-red-200 bg-red-50 p-6 sm:p-8">
          <h1 className="text-lg font-bold text-red-950">
            We couldn&apos;t load this listing
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-red-900">
            {currentError.error.message}
          </p>
          <Button
            variant="outline"
            className="mt-5"
            onClick={() => setReloadToken((token) => token + 1)}
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Try again
          </Button>
        </div>
      </section>
    );
  }

  if (!currentDetail) return null;

  const { listing, seller, category } = currentDetail;
  const images = listing.images;
  const activeIndex = Math.min(selectedImage, Math.max(images.length - 1, 0));
  const activeImage = images[activeIndex];
  const locationLabel = listing.location.area
    ? `${listing.location.area}, ${listing.location.city}`
    : listing.location.city;

  const isOwner = Boolean(sessionUser && sessionUser.id === listing.sellerId);
  const isAdmin = sessionUser?.role === "admin";
  const publiclyAvailable =
    listing.approvalStatus === "approved" &&
    listing.status === "active" &&
    listing.quantity >= 1 &&
    !listing.isDeleted;
  const isSold = listing.status === "sold" || listing.quantity < 1;

  const buyDisabled = !publiclyAvailable || isOwner || isAdmin;
  const buyLabel = isOwner
    ? "Your Listing"
    : isSold
      ? "Sold"
      : !publiclyAvailable
        ? "Unavailable"
        : "Buy Now";

  let buyHint = "Checkout and BDT payment arrive in Milestone 5.";
  if (isOwner) {
    buyHint = "You can't buy your own listing.";
  } else if (isSold) {
    buyHint = "This item has already been sold.";
  } else if (!publiclyAvailable) {
    buyHint = "This listing isn't available for purchase right now.";
  } else if (isAdmin) {
    buyHint = "Admin accounts cannot place orders.";
  } else if (!sessionUser) {
    buyHint = "You'll be asked to sign in before continuing to checkout.";
  }

  function handleBuyNow() {
    if (buyDisabled) return;
    if (!sessionUser) {
      router.push(
        `/login?redirect=${encodeURIComponent(`/listings/${listing.id}`)}`
      );
      return;
    }
    toast.info("Secure checkout with BDT payment arrives in Milestone 5.");
  }

  const sellerDisplayName = seller?.businessName ?? seller?.name ?? "Bechedaw seller";

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <Link
        href="/browse"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to listings
      </Link>

      {!publiclyAvailable ? (
        <div
          role="status"
          className="mt-5 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
        >
          <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <div>
            <p className="font-semibold">
              This listing is not publicly visible.
            </p>
            <p className="mt-0.5 text-xs leading-relaxed text-amber-800">
              Approval status: {listing.approvalStatus} · Availability:{" "}
              {listing.status}
              {listing.rejectionReason
                ? ` · Moderation note: ${listing.rejectionReason}`
                : ""}
            </p>
          </div>
        </div>
      ) : null}

      <div className="mt-6 grid items-start gap-8 lg:grid-cols-[1.05fr_0.95fr]">
        <section aria-label="Listing images" className="space-y-4">
          <div
            role="img"
            aria-label={`${listing.title} image ${activeIndex + 1} of ${Math.max(images.length, 1)}`}
            className="relative flex aspect-[4/3] items-center justify-center overflow-hidden rounded-3xl border border-border bg-primary/10 bg-cover bg-center text-primary shadow-sm"
            style={
              activeImage
                ? { backgroundImage: `url("${activeImage.replace(/"/g, "%22")}")` }
                : undefined
            }
          >
            {!activeImage ? (
              <Package className="h-12 w-12" aria-hidden="true" />
            ) : null}
            <span className="absolute left-4 top-4 rounded-full bg-stone-900/80 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-white backdrop-blur">
              {LISTING_CONDITION_LABELS[listing.condition]}
            </span>
            {listing.isFeatured ? (
              <span className="absolute right-4 top-4 inline-flex items-center gap-1 rounded-full bg-accent-soft px-3 py-1 text-xs font-semibold text-amber-800 ring-1 ring-amber-200">
                <Star className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                Featured
              </span>
            ) : null}
          </div>

          {images.length > 1 ? (
            <ul className="grid grid-cols-4 gap-3 sm:grid-cols-5">
              {images.map((image, index) => (
                <li key={`${image}-${index}`}>
                  <button
                    type="button"
                    onClick={() => setSelectedImage(index)}
                    aria-label={`View image ${index + 1} of ${images.length}`}
                    aria-current={index === activeIndex ? "true" : undefined}
                    className={`aspect-square w-full overflow-hidden rounded-2xl border bg-primary/10 bg-cover bg-center transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25 ${
                      index === activeIndex
                        ? "border-primary ring-2 ring-primary/30"
                        : "border-border hover:border-primary/50"
                    }`}
                    style={{
                      backgroundImage: `url("${image.replace(/"/g, "%22")}")`,
                    }}
                  />
                </li>
              ))}
            </ul>
          ) : null}

          <div className="rounded-3xl border border-border bg-card p-6 shadow-sm">
            <h2 className="text-base font-bold text-foreground">Description</h2>
            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-stone-600">
              {listing.description}
            </p>
          </div>
        </section>

        <div className="space-y-6">
          <section className="rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-7">
            <div className="flex flex-wrap items-center gap-2">
              {category ? (
                <Link
                  href={`/browse?category=${encodeURIComponent(category.slug)}`}
                  className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary transition-colors hover:bg-primary/15 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20"
                >
                  <Tag className="h-3.5 w-3.5" aria-hidden="true" />
                  {category.name}
                </Link>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-card-muted px-3 py-1 text-xs font-semibold text-muted">
                  <Tag className="h-3.5 w-3.5" aria-hidden="true" />
                  Uncategorised
                </span>
              )}
              <span className="inline-flex items-center gap-1.5 rounded-full bg-card-muted px-3 py-1 text-xs font-semibold text-stone-700">
                {LISTING_CONDITION_LABELS[listing.condition]}
              </span>
            </div>

            <h1 className="mt-4 text-2xl font-extrabold leading-tight tracking-tight text-foreground sm:text-3xl">
              {listing.title}
            </h1>

            <p className="mt-4 text-3xl font-extrabold tracking-tight text-foreground">
              {formatBdt(listing.price)}
            </p>
            <p className="mt-1 text-xs font-medium text-muted">
              Price shown in BDT · {listing.quantity}{" "}
              {listing.quantity === 1 ? "item" : "items"} available
            </p>

            <dl className="mt-5 grid gap-3 rounded-2xl bg-card-muted/70 p-4 text-sm sm:grid-cols-2">
              <div className="flex items-start gap-2.5">
                <MapPin
                  className="mt-0.5 h-4 w-4 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wider text-muted">
                    Location
                  </dt>
                  <dd className="mt-0.5 font-medium text-foreground">
                    {locationLabel}
                  </dd>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <CalendarDays
                  className="mt-0.5 h-4 w-4 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wider text-muted">
                    Listed
                  </dt>
                  <dd className="mt-0.5 font-medium text-foreground">
                    {formatDate(listing.createdAt)}
                  </dd>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Eye
                  className="mt-0.5 h-4 w-4 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wider text-muted">
                    Views
                  </dt>
                  <dd className="mt-0.5 font-medium text-foreground">
                    {listing.views} {listing.views === 1 ? "view" : "views"}
                  </dd>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <ShieldCheck
                  className="mt-0.5 h-4 w-4 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wider text-muted">
                    Payment
                  </dt>
                  <dd className="mt-0.5 font-medium text-foreground">
                    BDT via verified checkout
                  </dd>
                </div>
              </div>
            </dl>

            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <Button
                type="button"
                size="lg"
                disabled={buyDisabled}
                onClick={handleBuyNow}
                className="flex-1"
              >
                <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                {buyLabel}
              </Button>
              {publiclyAvailable && !isOwner ? (
                <WishlistToggleButton
                  listingId={listing.id}
                  listingTitle={listing.title}
                  variant="full"
                />
              ) : null}
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted">{buyHint}</p>
          </section>

          <section className="rounded-3xl border border-border bg-card p-6 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted">
              Sold by
            </p>
            {seller ? (
              <>
                <div className="mt-4 flex items-start gap-4">
                  <span
                    aria-hidden="true"
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-sm font-bold text-primary"
                  >
                    {getInitials(seller.businessName ?? seller.name)}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-base font-bold text-foreground">
                      {sellerDisplayName}
                    </p>
                    <p className="mt-0.5 inline-flex items-center gap-1 text-xs font-medium text-primary">
                      <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      Approved seller
                      {seller.businessName ? ` · ${seller.name}` : ""}
                    </p>
                    {seller.businessDescription ? (
                      <p className="mt-2 text-sm leading-relaxed text-muted">
                        {seller.businessDescription}
                      </p>
                    ) : null}
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between gap-3 rounded-2xl bg-card-muted/70 px-4 py-3">
                  <div className="flex items-center gap-1.5">
                    <Star
                      className="h-4 w-4 fill-amber-500 text-amber-500"
                      aria-hidden="true"
                    />
                    <span className="text-sm font-bold text-foreground">
                      {seller.ratingCount > 0
                        ? seller.ratingAverage.toFixed(1)
                        : "New seller"}
                    </span>
                  </div>
                  <span className="text-xs text-muted">
                    {seller.ratingCount > 0
                      ? `${seller.ratingCount} verified ${
                          seller.ratingCount === 1 ? "review" : "reviews"
                        }`
                      : "No reviews yet"}
                  </span>
                </div>
                <p className="mt-3 text-xs text-muted">
                  Seller since {formatDate(seller.createdAt)}
                </p>
              </>
            ) : (
              <p className="mt-3 text-sm text-muted">
                Seller information is currently unavailable.
              </p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
