"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowLeft,
  CircleAlert,
  CreditCard,
  Lock,
  MapPin,
  Package,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  TriangleAlert,
} from "lucide-react";
import { toast } from "sonner";
import {
  RequireAuth,
  useAuthProfile,
} from "@/components/auth/RequireAuth";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { ApiClientError } from "@/lib/api";
import { formatBdt } from "@/lib/utils";
import { checkoutSchema, type CheckoutFormValues } from "@/schemas/checkout";
import { LISTING_CONDITION_LABELS } from "@/schemas/listing";
import { fetchListingDetail } from "@/services/listings";
import { initiateCheckout } from "@/services/payments";
import type { ListingDetail, Role } from "@/types";

const BUYER_ROLES: Role[] = ["user", "seller"];

interface CheckoutResult {
  key: string;
  detail: ListingDetail;
}

interface CheckoutLoadError {
  key: string;
  error: ApiClientError;
  notFound: boolean;
}

export function CheckoutSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading checkout"
      className="mx-auto max-w-6xl"
    >
      <div className="h-4 w-36 animate-pulse rounded-full bg-card-muted" />
      <div className="mt-4 h-8 w-56 animate-pulse rounded bg-card-muted" />
      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-4 rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-8">
          <div className="h-6 w-40 animate-pulse rounded bg-card-muted" />
          <div className="h-11 w-full animate-pulse rounded-xl bg-card-muted" />
          <div className="h-11 w-full animate-pulse rounded-xl bg-card-muted" />
          <div className="h-24 w-full animate-pulse rounded-xl bg-card-muted" />
          <div className="h-11 w-40 animate-pulse rounded-xl bg-card-muted" />
          <div className="h-12 w-full animate-pulse rounded-xl bg-card-muted" />
        </div>
        <div className="space-y-4 rounded-3xl border border-border bg-card p-6 shadow-sm">
          <div className="aspect-[4/3] w-full animate-pulse rounded-2xl bg-card-muted" />
          <div className="h-6 w-4/5 animate-pulse rounded bg-card-muted" />
          <div className="h-8 w-1/2 animate-pulse rounded bg-card-muted" />
          <div className="h-16 w-full animate-pulse rounded-2xl bg-card-muted" />
        </div>
      </div>
    </div>
  );
}

export function CheckoutPage() {
  return (
    <Suspense fallback={<CheckoutSkeleton />}>
      <RequireAuth roles={BUYER_ROLES}>
        <CheckoutView />
      </RequireAuth>
    </Suspense>
  );
}

export function CheckoutView() {
  const params = useParams<{ listingId: string }>();
  const rawId = params?.listingId;
  const listingIdParam = Array.isArray(rawId) ? (rawId[0] ?? "") : (rawId ?? "");
  const { profile } = useAuthProfile();

  const [reloadToken, setReloadToken] = useState(0);
  const [result, setResult] = useState<CheckoutResult | null>(null);
  const [errorState, setErrorState] = useState<CheckoutLoadError | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const requestIdRef = useRef(0);

  const currentKey = `${listingIdParam}|${reloadToken}`;

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<CheckoutFormValues>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      recipientName: profile.name ?? "",
      phone: profile.phone ?? "",
      address: profile.address ?? "",
      city: "",
    },
  });

  useEffect(() => {
    if (!listingIdParam) return;
    const requestId = ++requestIdRef.current;
    const key = `${listingIdParam}|${reloadToken}`;
    let cancelled = false;

    async function load(): Promise<void> {
      try {
        const detail = await fetchListingDetail(listingIdParam);
        if (cancelled || requestId !== requestIdRef.current) return;
        setResult({ key, detail });
        setErrorState(null);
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
  }, [listingIdParam, reloadToken]);

  const currentDetail = result?.key === currentKey ? result.detail : null;
  const currentError = errorState?.key === currentKey ? errorState : null;
  const loading = !currentDetail && !currentError;

  if (!listingIdParam || currentError?.notFound) {
    return (
      <section className="mx-auto flex max-w-2xl flex-col items-center px-4 py-16 text-center sm:px-6">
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
          This item may have been sold, removed, or is awaiting moderation.
          Browse other approved listings from verified sellers instead.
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

  if (loading) return <CheckoutSkeleton />;

  if (currentError) {
    return (
      <section className="mx-auto max-w-2xl">
        <div className="rounded-3xl border border-red-200 bg-red-50 p-6 sm:p-8">
          <h1 className="text-lg font-bold text-red-950">
            We couldn&apos;t load checkout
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
  const isOwner = listing.sellerId === profile.id;
  const isSold = listing.status === "sold" || listing.quantity < 1;
  const publiclyAvailable =
    listing.approvalStatus === "approved" &&
    listing.status === "active" &&
    listing.quantity >= 1 &&
    !listing.isDeleted;
  const canCheckout = publiclyAvailable && !isOwner;

  const sellerDisplayName =
    seller?.businessName ?? seller?.name ?? "Bechedaw seller";
  const locationLabel = listing.location.area
    ? `${listing.location.area}, ${listing.location.city}`
    : listing.location.city;

  async function onSubmit(values: CheckoutFormValues) {
    if (!canCheckout || isSubmitting) return;
    setSubmitError(null);

    try {
      const session = await initiateCheckout({
        listingId: listing.id,
        shippingAddress: {
          recipientName: values.recipientName.trim(),
          phone: values.phone.trim(),
          address: values.address.trim(),
          city: values.city.trim(),
        },
      });
      toast.success("Secure payment session created. Redirecting to SSLCommerz…");
      window.location.assign(session.paymentUrl);
    } catch (error) {
      if (error instanceof ApiClientError) {
        if (error.details && error.details.length > 0) {
          let mapped = false;
          for (const detail of error.details) {
            const field = detail.field.replace(/^shippingAddress\./, "");
            if (
              field === "recipientName" ||
              field === "phone" ||
              field === "address" ||
              field === "city"
            ) {
              setError(field, { type: "server", message: detail.message });
              mapped = true;
            }
          }
          if (mapped) return;
        }

        if (error.code === "LISTING_RESERVED") {
          const message =
            "This item is currently reserved by another buyer. Please try again shortly.";
          setSubmitError(message);
          toast.error(message);
          return;
        }
        if (error.code === "LISTING_UNAVAILABLE") {
          const message =
            "This item is no longer available. It may have just been sold.";
          setSubmitError(message);
          toast.error(message);
          setReloadToken((token) => token + 1);
          return;
        }
        if (error.code === "CANNOT_BUY_OWN_LISTING") {
          const message = "You cannot purchase your own listing.";
          setSubmitError(message);
          toast.error(message);
          return;
        }
        if (error.code === "LISTING_NOT_FOUND") {
          const message = "This listing is no longer available.";
          setSubmitError(message);
          toast.error(message);
          setReloadToken((token) => token + 1);
          return;
        }
        setSubmitError(error.message);
        toast.error(error.message);
        return;
      }

      const message =
        "We couldn't start checkout right now. Please check your connection and try again.";
      setSubmitError(message);
      toast.error(message);
    }
  }

  return (
    <div className="mx-auto max-w-6xl">
      <Link
        href={`/listings/${listing.id}`}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to listing
      </Link>

      <header className="mt-5">
        <p className="text-xs font-semibold uppercase tracking-wider text-primary">
          Secure checkout
        </p>
        <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
          Review and pay in BDT
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
          Confirm your delivery details and the live listing price before
          continuing to SSLCommerz. This item is reserved for 15 minutes while
          you complete payment.
        </p>
      </header>

      <div className="mt-8 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-5">
          {!canCheckout ? (
            <section
              role="alert"
              className={`rounded-3xl border p-6 shadow-sm sm:p-8 ${
                isOwner
                  ? "border-amber-200 bg-amber-50 text-amber-900"
                  : "border-border bg-card"
              }`}
            >
              <div className="flex items-start gap-3">
                <span
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
                    isOwner
                      ? "bg-amber-100 text-amber-700"
                      : "bg-primary/10 text-primary"
                  }`}
                >
                  {isOwner ? (
                    <TriangleAlert className="h-5 w-5" aria-hidden="true" />
                  ) : (
                    <ShoppingBag className="h-5 w-5" aria-hidden="true" />
                  )}
                </span>
                <div>
                  <h2 className="text-lg font-bold text-foreground">
                    {isOwner
                      ? "This is your own listing"
                      : isSold
                        ? "This item has already been sold"
                        : "This listing isn't available for purchase"}
                  </h2>
                  <p
                    className={`mt-1.5 max-w-xl text-sm leading-relaxed ${
                      isOwner ? "text-amber-800" : "text-muted"
                    }`}
                  >
                    {isOwner
                      ? "You can't buy your own listing. Manage its status from your seller dashboard instead."
                      : isSold
                        ? "Another buyer completed payment for this item. Browse other approved listings to find something similar."
                        : "It may be awaiting moderation or temporarily unavailable. Browse other approved listings from verified sellers."}
                  </p>
                  <div className="mt-5 flex flex-wrap gap-3">
                    <Link
                      href="/browse"
                      className="inline-flex h-11 items-center justify-center rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/30"
                    >
                      Browse listings
                    </Link>
                    {isOwner ? (
                      <Link
                        href={`/listings/${listing.id}`}
                        className="inline-flex h-11 items-center justify-center rounded-xl border border-border bg-card px-5 text-sm font-semibold text-foreground transition-colors hover:bg-card-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
                      >
                        Back to listing
                      </Link>
                    ) : null}
                  </div>
                </div>
              </div>
            </section>
          ) : (
            <form
              onSubmit={handleSubmit(onSubmit)}
              noValidate
              className="rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-8"
            >
              <div className="mb-6">
                <h2 className="text-lg font-bold text-foreground">
                  Shipping details
                </h2>
                <p className="mt-1 text-sm leading-relaxed text-muted">
                  Enter the recipient and delivery address for this order. These
                  details are shared with the seller only after payment is
                  verified.
                </p>
              </div>

              {submitError ? (
                <div
                  role="alert"
                  className="mb-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-800"
                >
                  <CircleAlert
                    className="mt-0.5 h-4 w-4 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{submitError}</span>
                </div>
              ) : null}

              <div className="space-y-4">
                <Field
                  id="checkout-recipient"
                  label="Recipient full name"
                  required
                  error={errors.recipientName?.message}
                >
                  <Input
                    id="checkout-recipient"
                    autoComplete="name"
                    placeholder="Who should receive the item?"
                    invalid={Boolean(errors.recipientName)}
                    aria-describedby={
                      errors.recipientName ? "checkout-recipient-error" : undefined
                    }
                    {...register("recipientName")}
                  />
                </Field>

                <div className="grid gap-4 sm:grid-cols-2">
                  <Field
                    id="checkout-phone"
                    label="Mobile number"
                    required
                    hint="Bangladeshi number, e.g. 01700000000 or +8801700000000"
                    error={errors.phone?.message}
                  >
                    <Input
                      id="checkout-phone"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      placeholder="01700000000"
                      invalid={Boolean(errors.phone)}
                      aria-describedby={
                        errors.phone
                          ? "checkout-phone-error"
                          : "checkout-phone-hint"
                      }
                      {...register("phone")}
                    />
                  </Field>

                  <Field
                    id="checkout-city"
                    label="City"
                    required
                    error={errors.city?.message}
                  >
                    <Input
                      id="checkout-city"
                      autoComplete="address-level2"
                      placeholder="e.g. Dhaka"
                      invalid={Boolean(errors.city)}
                      aria-describedby={
                        errors.city ? "checkout-city-error" : undefined
                      }
                      {...register("city")}
                    />
                  </Field>
                </div>

                <Field
                  id="checkout-address"
                  label="Full delivery address"
                  required
                  error={errors.address?.message}
                >
                  <Input
                    id="checkout-address"
                    autoComplete="street-address"
                    placeholder="House / road / area and any delivery landmark"
                    invalid={Boolean(errors.address)}
                    aria-describedby={
                      errors.address ? "checkout-address-error" : undefined
                    }
                    {...register("address")}
                  />
                </Field>
              </div>

              <div className="mt-7 border-t border-border pt-6">
                <Button
                  type="submit"
                  size="lg"
                  loading={isSubmitting}
                  className="w-full"
                >
                  {!isSubmitting ? (
                    <CreditCard className="h-4 w-4" aria-hidden="true" />
                  ) : null}
                  {isSubmitting
                    ? "Redirecting to SSLCommerz…"
                    : "Proceed to Payment"}
                </Button>
                <p className="mt-3 flex items-start gap-2 text-xs leading-relaxed text-muted">
                  <Lock
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  You&apos;ll be redirected to SSLCommerz&apos;s secure payment
                  page to pay in BDT. This item is reserved for 15 minutes while
                  you pay. Your order is created only after the payment is
                  verified server-side.
                </p>
              </div>
            </form>
          )}

          <section className="flex items-start gap-3 rounded-2xl border border-border bg-card p-4 text-sm sm:p-5">
            <ShieldCheck
              className="mt-0.5 h-5 w-5 shrink-0 text-primary"
              aria-hidden="true"
            />
            <div>
              <h2 className="font-semibold text-foreground">
                Escrow-protected payment
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-muted sm:text-sm">
                Your payment is held in escrow and released only after both you
                and the seller confirm delivery. If something goes wrong, you
                can request a refund from the order.
              </p>
            </div>
          </section>
        </div>

        <aside
          aria-label="Order summary"
          className="space-y-4 lg:sticky lg:top-24"
        >
          <section className="rounded-3xl border border-border bg-card p-6 shadow-sm">
            <h2 className="text-lg font-bold text-foreground">Order summary</h2>

            <div
              role="img"
              aria-label={listing.title}
              className="mt-4 flex aspect-[4/3] w-full items-center justify-center rounded-2xl border border-border bg-primary/10 bg-cover bg-center text-primary"
              style={
                listing.images[0]
                  ? {
                      backgroundImage: `url("${listing.images[0].replace(/"/g, "%22")}")`,
                    }
                  : undefined
              }
            >
              {!listing.images[0] ? (
                <Package className="h-10 w-10" aria-hidden="true" />
              ) : null}
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              {category ? (
                <span className="rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-primary">
                  {category.name}
                </span>
              ) : null}
              <span className="rounded-full bg-card-muted px-2.5 py-1 text-[11px] font-semibold text-stone-700">
                {LISTING_CONDITION_LABELS[listing.condition]}
              </span>
            </div>

            <h3 className="mt-2.5 text-base font-bold leading-snug text-foreground">
              <Link
                href={`/listings/${listing.id}`}
                className="underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20"
              >
                {listing.title}
              </Link>
            </h3>
            <p className="mt-1 text-xs font-medium text-muted">
              Sold by {sellerDisplayName}
            </p>
            <p className="mt-1.5 flex items-center gap-1.5 text-xs text-muted">
              <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {locationLabel}
            </p>

            <dl className="mt-5 space-y-2.5 border-t border-border pt-4 text-sm">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted">Item price</dt>
                <dd className="font-semibold text-foreground">
                  {formatBdt(listing.price)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted">Quantity</dt>
                <dd className="font-semibold text-foreground">1</dd>
              </div>
              <div className="flex items-center justify-between gap-3 border-t border-border pt-3">
                <dt className="text-base font-bold text-foreground">Total</dt>
                <dd className="text-xl font-extrabold tracking-tight text-foreground">
                  {formatBdt(listing.price)}
                </dd>
              </div>
            </dl>

            <p className="mt-3 text-[11px] leading-relaxed text-muted">
              BDT only. The price shown is loaded live from the listing record
              and is re-checked from the database when you start payment.
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
}
