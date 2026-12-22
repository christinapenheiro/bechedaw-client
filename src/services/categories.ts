import { apiFetch } from "@/lib/api";
import type { Category, CategoryPayload } from "@/types";

export async function fetchCategories(includeInactive = false): Promise<Category[]> {
  const qs = includeInactive ? "?includeInactive=true" : "";
  const response = await apiFetch<Category[]>(`/api/v1/categories${qs}`, {
    authenticated: includeInactive,
  });
  return response.data;
}

export async function fetchCategoryBySlug(slug: string): Promise<Category> {
  const response = await apiFetch<Category>(
    `/api/v1/categories/${encodeURIComponent(slug)}`,
    { authenticated: false }
  );
  return response.data;
}

export async function createCategory(payload: CategoryPayload): Promise<Category> {
  const response = await apiFetch<Category>("/api/v1/admin/categories", {
    method: "POST",
    body: payload,
  });
  return response.data;
}

export async function updateCategory(
  id: string,
  payload: Partial<CategoryPayload>
): Promise<Category> {
  const response = await apiFetch<Category>(
    `/api/v1/admin/categories/${encodeURIComponent(id)}`,
    { method: "PATCH", body: payload }
  );
  return response.data;
}

export async function deleteCategory(id: string): Promise<{ deletedId: string }> {
  const response = await apiFetch<{ deletedId: string }>(
    `/api/v1/admin/categories/${encodeURIComponent(id)}`,
    { method: "DELETE" }
  );
  return response.data;
}
