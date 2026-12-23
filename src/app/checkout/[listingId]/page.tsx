import type { Metadata } from "next";
import { CheckoutPage } from "@/components/checkout/CheckoutView";

export const metadata: Metadata = {
  title: "Secure Checkout",
  description:
    "Review the authoritative BDT listing price, confirm your shipping details, and pay securely via SSLCommerz on Bechedaw.com.",
};

export default function CheckoutListingPage() {
  return <CheckoutPage />;
}
