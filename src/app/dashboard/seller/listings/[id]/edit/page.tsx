"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { ArrowLeft, Pencil, RefreshCw } from "lucide-react";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { ListingForm } from "@/components/seller/ListingForm";
import { Button } from "@/components/ui/button";
import { LoadingPanel } from "@/components/ui/loading-panel";
import { ApiClientError } from "@/lib/api";
import { fetchSellerListings } from "@/services/listings";
import type { Role, SellerListing } from "@/types";

const SELLER_ROLES: Role[] = ["seller"];

export default function EditListingPage() {
  return (
    <Suspense
      fallback={<LoadingPanel label="Loading listing…" withSkeleton />}
    >
      <RequireAuth roles={SELLER_ROLES} requireApprovedSeller>
        <EditListing />
      </RequireAuth>
    </Suspense>
  );
}

function EditListing() {
  const params = useParams<{ id: string }>();
  const listingId = typeof params?.id === "string" ? params.id : "";
  const router = useRouter();

  const [listing, setListing] = useState<SellerListing | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiClientError | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const requestIdRef = useRef(0);

  useEffect(() => {
    if (!listingId) return;
    const requestId = ++requestIdRef.current;
    let cancelled = false;

    async function load(): Promise<void> {
      try {
        let page = 1;
        let found: SellerListing | null = null;

        while (!found) {
          const result = await fetchSellerListings({ page, limit: 50 });
          if (cancelled || requestId !== requestIdRef.current) return;
          found = result.items.find((item) => item.id === listingId) ?? null;
          if (found || page >= result.meta.totalPages) break;
          page += 1;
        }

        if (cancelled || requestId !== requestIdRef.current) return;
        if (!found) {
          setError(
            new ApiClientError(
              404,
              "LISTING_NOT_FOUND",
              "This listing could not be found. It may have been removed."
            )
          );
          setListing(null);
        } else {
          setListing(found);
          setError(null);
        }
      } catch (err) {
        if (cancelled || requestId !== requestIdRef.current) return;
        setError(
          err instanceof ApiClientError
            ? err
            : new ApiClientError(500, "UNKNOWN", "Unable to load this listing.")
        );
      } finally {
        if (!cancelled && requestId === requestIdRef.current) setLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [listingId, reloadToken]);

  function retry() {
    setLoading(true);
    setError(null);
    setReloadToken((token) => token + 1);
  }

  if (!listingId) {
    return (
      <>
        <DashboardHeader
          title="Edit listing"
          description="Update the details of one of your listings."
        />
        <section className="rounded-3xl border border-red-200 bg-red-50 p-6 sm:p-8">
          <h2 className="text-lg font-bold text-red-950">
            This listing link is invalid
          </h2>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-red-900">
            Return to your listings and choose an item to edit.
          </p>
          <Link
            href="/dashboard/seller/listings"
            className="mt-5 inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 text-sm font-semibold text-foreground transition-colors hover:bg-card-muted"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to my listings
          </Link>
        </section>
      </>
    );
  }

  return (
    <>
      <DashboardHeader
        badge={
          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-primary">
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            Edit listing
          </span>
        }
        title={listing ? listing.title : "Edit listing"}
        description="Update item details, photos, price, or availability settings."
        actions={
          <Link
            href="/dashboard/seller/listings"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 text-sm font-semibold text-foreground transition-colors hover:bg-card-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            My listings
          </Link>
        }
      />

      {loading && !listing ? (
        <LoadingPanel label="Loading listing details…" withSkeleton />
      ) : error ? (
        <section className="rounded-3xl border border-red-200 bg-red-50 p-6 sm:p-8">
          <h2 className="text-lg font-bold text-red-950">
            We couldn&apos;t load this listing
          </h2>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-red-900">
            {error.message}
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            {error.status !== 404 ? (
              <Button variant="outline" onClick={retry}>
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                Try again
              </Button>
            ) : null}
            <Link
              href="/dashboard/seller/listings"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 text-sm font-semibold text-foreground transition-colors hover:bg-card-muted"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to my listings
            </Link>
          </div>
        </section>
      ) : listing ? (
        <ListingForm
          mode="edit"
          initialListing={listing}
          onSaved={() => {
            router.push("/dashboard/seller/listings");
          }}
        />
      ) : null}
    </>
  );
}
