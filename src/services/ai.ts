import { apiFetch } from "@/lib/api";
import type {
  AssistantChatResponse,
  AssistantHistoryMessage,
} from "@/types";

/** Mirrors server validation limits (VAL-012) so we can fail fast client-side. */
export const ASSISTANT_MESSAGE_MAX_LENGTH = 1000;
export const ASSISTANT_HISTORY_MAX_MESSAGES = 12;
export const ASSISTANT_HISTORY_CONTENT_MAX_LENGTH = 2000;

export interface AssistantChatPayload {
  message: string;
  history?: AssistantHistoryMessage[];
}

/**
 * Sends a single chat message to the platform assistant. Works for anonymous
 * visitors and signed-in users; never includes private account data.
 */
export async function askAssistant(
  payload: AssistantChatPayload
): Promise<AssistantChatResponse> {
  const message = payload.message.trim();

  const history = (payload.history ?? [])
    .filter((entry) => entry.content.trim().length > 0)
    .slice(-ASSISTANT_HISTORY_MAX_MESSAGES)
    .map((entry) => ({
      role: entry.role,
      content: entry.content.trim().slice(0, ASSISTANT_HISTORY_CONTENT_MAX_LENGTH),
    }));

  const body: AssistantChatPayload = { message };
  if (history.length > 0) body.history = history;

  const response = await apiFetch<AssistantChatResponse>(
    "/api/v1/ai/assistant",
    {
      method: "POST",
      body,
      optionalAuth: true,
    }
  );
  return response.data;
}
