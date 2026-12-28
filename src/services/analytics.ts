import { apiFetch } from "@/lib/api";
import type {
  AdminAnalyticsOverview,
  AnalyticsMonths,
  BuyerAnalytics,
  SellerAnalytics,
} from "@/types";

/** Buyer dashboard KPIs and recent activity (own data only). */
export async function fetchBuyerAnalytics(): Promise<BuyerAnalytics> {
  const response = await apiFetch<BuyerAnalytics>("/api/v1/analytics/buyer");
  return response.data;
}

/** Approved seller dashboard KPIs and monthly revenue trend (own data only). */
export async function fetchSellerAnalytics(
  months: AnalyticsMonths = 6
): Promise<SellerAnalytics> {
  const response = await apiFetch<SellerAnalytics>(
    `/api/v1/analytics/seller?months=${months}`
  );
  return response.data;
}

/** Platform-wide admin analytics overview and monthly trends. */
export async function fetchAdminAnalyticsOverview(
  months: AnalyticsMonths = 6
): Promise<AdminAnalyticsOverview> {
  const response = await apiFetch<AdminAnalyticsOverview>(
    `/api/v1/admin/analytics/overview?months=${months}`
  );
  return response.data;
}
