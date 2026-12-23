import type { Metadata } from "next";
import { Suspense } from "react";
import { CheckoutCancelView } from "@/components/checkout/CheckoutResultViews";
import { LoadingPanel } from "@/components/ui/loading-panel";

export const metadata: Metadata = {
  title: "Checkout Cancelled",
  description:
    "You cancelled Bechedaw.com checkout before paying. No order was created and the item is available again.",
};

export default function CheckoutCancelPage() {
  return (
    <Suspense fallback={<LoadingPanel label="Loading payment status…" />}>
      <CheckoutCancelView />
    </Suspense>
  );
}
