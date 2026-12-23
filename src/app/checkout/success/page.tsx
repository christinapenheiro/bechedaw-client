import type { Metadata } from "next";
import { Suspense } from "react";
import { CheckoutSuccessView } from "@/components/checkout/CheckoutResultViews";
import { LoadingPanel } from "@/components/ui/loading-panel";

export const metadata: Metadata = {
  title: "Order Confirmed",
  description:
    "Your Bechedaw.com order is confirmed after server-verified BDT payment.",
};

export default function CheckoutSuccessPage() {
  return (
    <Suspense fallback={<LoadingPanel label="Loading your payment status…" />}>
      <CheckoutSuccessView />
    </Suspense>
  );
}
