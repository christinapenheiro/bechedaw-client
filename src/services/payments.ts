import { apiFetch } from "@/lib/api";
import type { CheckoutSession, ShippingAddress } from "@/types";

export interface InitiateCheckoutPayload {
  listingId: string;
  shippingAddress: ShippingAddress;
}

/**
 * Starts a checkout: the backend locks the listing for 15 minutes, creates a
 * pending payment intent using the authoritative DB BDT price, and returns the
 * hosted SSLCommerz gateway URL to redirect the browser to.
 */
export async function initiateCheckout(
  payload: InitiateCheckoutPayload
): Promise<CheckoutSession> {
  const response = await apiFetch<CheckoutSession>(
    "/api/v1/payments/checkout/initiate",
    {
      method: "POST",
      body: payload,
    }
  );
  return response.data;
}
