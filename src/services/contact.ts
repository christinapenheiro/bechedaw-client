import { apiFetch } from "@/lib/api";
import type { ContactPayload } from "@/types";

export async function sendContactMessage(
  payload: ContactPayload
): Promise<{ sent: boolean }> {
  const response = await apiFetch<{ sent: boolean }>("/api/v1/contact", {
    method: "POST",
    body: payload,
    authenticated: false,
  });
  return response.data;
}
