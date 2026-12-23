import type { Metadata } from "next";
import { Suspense } from "react";
import {
  ListingDetailSkeleton,
  ListingDetailView,
} from "@/components/listings/ListingDetailView";

export const metadata: Metadata = {
  title: "Listing Details",
  description:
    "View item details, seller trust score, condition, location, and BDT price on Bechedaw.com.",
};

export default function ListingDetailPage() {
  return (
    <Suspense fallback={<ListingDetailSkeleton />}>
      <ListingDetailView />
    </Suspense>
  );
}
