"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, PlusCircle } from "lucide-react";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { ListingForm } from "@/components/seller/ListingForm";
import type { Role } from "@/types";

const SELLER_ROLES: Role[] = ["seller"];

export default function CreateListingPage() {
  return (
    <RequireAuth roles={SELLER_ROLES} requireApprovedSeller>
      <CreateListing />
    </RequireAuth>
  );
}

function CreateListing() {
  const router = useRouter();

  return (
    <>
      <DashboardHeader
        badge={
          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-primary">
            <PlusCircle className="h-3.5 w-3.5" aria-hidden="true" />
            New listing
          </span>
        }
        title="Create listing"
        description="Add photos, pricing in BDT, and item details. New listings are reviewed by an admin before they appear publicly."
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
      <ListingForm
        mode="create"
        onSaved={() => {
          router.push("/dashboard/seller/listings");
        }}
      />
    </>
  );
}
