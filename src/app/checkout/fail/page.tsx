import type { Metadata } from "next";
import { Suspense } from "react";
import { CheckoutFailView } from "@/components/checkout/CheckoutResultViews";
import { LoadingPanel } from "@/components/ui/loading-panel";

export const metadata: Metadata = {
  title: "Payment Not Completed",
  description:
    "Your Bechedaw.com checkout payment was not completed. No order was created and you can retry.",
};

export default function CheckoutFailPage() {
  return (
    <Suspense fallback={<LoadingPanel label="Loading payment status…" />}>
      <CheckoutFailView />
    </Suspense>
  );
}
