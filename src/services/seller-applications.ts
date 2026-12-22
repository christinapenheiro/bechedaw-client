import { apiFetch } from "@/lib/api";
import type {
  AdminSellerApplication,
  MySellerApplications,
  NidDocumentUpload,
  PaginationMeta,
  SellerApplication,
  SellerApplicationStatus,
  SignedDocumentUrl,
} from "@/types";

export interface SubmitSellerApplicationPayload {
  businessName: string;
  businessDescription: string;
  nidOrDocument: NidDocumentUpload;
}

export async function submitSellerApplication(
  payload: SubmitSellerApplicationPayload
): Promise<SellerApplication> {
  const response = await apiFetch<SellerApplication>(
    "/api/v1/seller-applications",
    { method: "POST", body: payload }
  );
  return response.data;
}

export async function fetchMySellerApplications(): Promise<MySellerApplications> {
  const response = await apiFetch<MySellerApplications>(
    "/api/v1/seller-applications/me"
  );
  return response.data;
}

export interface AdminSellerApplicationsQuery {
  status?: SellerApplicationStatus;
  page?: number;
  limit?: number;
}

export async function fetchAdminSellerApplications(
  query: AdminSellerApplicationsQuery = {}
): Promise<{
  items: AdminSellerApplication[];
  meta: PaginationMeta | undefined;
}> {
  const params = new URLSearchParams();
  if (query.status) params.set("status", query.status);
  if (query.page !== undefined) params.set("page", String(query.page));
  if (query.limit !== undefined) params.set("limit", String(query.limit));
  const qs = params.toString();

  const response = await apiFetch<AdminSellerApplication[], PaginationMeta>(
    `/api/v1/admin/seller-applications${qs ? `?${qs}` : ""}`
  );
  return { items: response.data, meta: response.meta };
}

export async function fetchAdminSellerDocumentUrl(
  applicationId: string
): Promise<SignedDocumentUrl> {
  const response = await apiFetch<SignedDocumentUrl>(
    `/api/v1/admin/seller-applications/${encodeURIComponent(applicationId)}/document`
  );
  return response.data;
}

export interface ReviewSellerApplicationPayload {
  decision: "approved" | "rejected";
  rejectionReason?: string;
}

export async function reviewSellerApplication(
  applicationId: string,
  payload: ReviewSellerApplicationPayload
): Promise<SellerApplication> {
  const response = await apiFetch<SellerApplication>(
    `/api/v1/admin/seller-applications/${encodeURIComponent(applicationId)}/review`,
    { method: "PATCH", body: payload }
  );
  return response.data;
}
