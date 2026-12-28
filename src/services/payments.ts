import { apiFetch } from "@/lib/api";
import type {
  AdminTransaction,
  CheckoutSession,
  PaginationMeta,
  PaymentStatus,
  PaymentSummary,
  ShippingAddress,
} from "@/types";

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

export interface MyPaymentHistoryQuery {
  role: "buyer" | "seller";
  page?: number;
  limit?: number;
}

export interface PaymentsPage {
  items: PaymentSummary[];
  meta: PaginationMeta;
}

export async function fetchMyPaymentHistory(
  query: MyPaymentHistoryQuery
): Promise<PaymentsPage> {
  const params = new URLSearchParams();
  params.set("role", query.role);
  if (query.page !== undefined) params.set("page", String(query.page));
  if (query.limit !== undefined) params.set("limit", String(query.limit));

  const response = await apiFetch<PaymentSummary[], PaginationMeta>(
    `/api/v1/payments/my-history?${params.toString()}`
  );
  const items = response.data;
  return {
    items,
    meta:
      response.meta ?? {
        page: query.page ?? 1,
        limit: query.limit ?? 20,
        total: items.length,
        totalPages: items.length > 0 ? 1 : 0,
      },
  };
}

export interface AdminTransactionsQuery {
  status?: PaymentStatus;
  search?: string;
  from?: string;
  to?: string;
  page?: number;
  limit?: number;
}

export interface AdminTransactionsPage {
  items: AdminTransaction[];
  meta: PaginationMeta;
}

export async function fetchAdminTransactions(
  query: AdminTransactionsQuery = {}
): Promise<AdminTransactionsPage> {
  const params = new URLSearchParams();
  if (query.status) params.set("status", query.status);
  if (query.search?.trim()) params.set("search", query.search.trim());
  if (query.from) params.set("from", query.from);
  if (query.to) params.set("to", query.to);
  if (query.page !== undefined) params.set("page", String(query.page));
  if (query.limit !== undefined) params.set("limit", String(query.limit));
  const qs = params.toString();

  const response = await apiFetch<AdminTransaction[], PaginationMeta>(
    `/api/v1/admin/transactions${qs ? `?${qs}` : ""}`
  );
  const items = response.data;
  return {
    items,
    meta:
      response.meta ?? {
        page: query.page ?? 1,
        limit: query.limit ?? 20,
        total: items.length,
        totalPages: items.length > 0 ? 1 : 0,
      },
  };
}
