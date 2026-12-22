import { apiFetch } from "@/lib/api";
import type { NidDocumentUpload } from "@/types";

export async function uploadNidDocument(file: File): Promise<NidDocumentUpload> {
  const formData = new FormData();
  formData.append("file", file);

  const response = await apiFetch<NidDocumentUpload>("/api/v1/uploads/nid", {
    method: "POST",
    body: formData,
  });
  return response.data;
}
