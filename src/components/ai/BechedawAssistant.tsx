"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import {
  AlertCircle,
  Loader2,
  MessageCircle,
  Plus,
  RefreshCw,
  Send,
  Sparkles,
  X,
} from "lucide-react";
import { AssistantListingCardItem } from "@/components/ai/AssistantListingCardItem";
import { ApiClientError } from "@/lib/api";
import { cn } from "@/lib/utils";
import {
  askAssistant,
  ASSISTANT_HISTORY_CONTENT_MAX_LENGTH,
  ASSISTANT_HISTORY_MAX_MESSAGES,
  ASSISTANT_MESSAGE_MAX_LENGTH,
} from "@/services/ai";
import type {
  AssistantHistoryMessage,
  AssistantListingCard,
} from "@/types";

const STORAGE_KEY = "bechedaw:assistant:session:v1";
const MAX_STORED_MESSAGES = 30;

const SUGGESTIONS = [
  "Find a used iPhone under 30,000 BDT",
  "Show me available laptops",
  "How does escrow work?",
  "How do I become a seller?",
];

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  recommendedListings?: AssistantListingCard[];
  isError?: boolean;
}

function createMessageId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `msg-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isStoredMessage(value: unknown): value is ChatMessage {
  if (!isRecord(value)) return false;
  if (typeof value.id !== "string" || typeof value.content !== "string") {
    return false;
  }
  if (value.role !== "user" && value.role !== "assistant") return false;
  if (value.recommendedListings !== undefined) {
    if (!Array.isArray(value.recommendedListings)) return false;
    for (const card of value.recommendedListings) {
      if (
        !isRecord(card) ||
        typeof card.id !== "string" ||
        typeof card.title !== "string" ||
        typeof card.price !== "number" ||
        typeof card.condition !== "string"
      ) {
        return false;
      }
    }
  }
  return true;
}

function loadStoredMessages(): ChatMessage[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(isStoredMessage)
      .slice(-MAX_STORED_MESSAGES)
      .map((message) => ({
        id: message.id,
        role: message.role,
        content: message.content,
        recommendedListings: Array.isArray(message.recommendedListings)
          ? message.recommendedListings
          : undefined,
        isError: Boolean(message.isError),
      }));
  } catch {
    return [];
  }
}

function persistMessages(messages: ChatMessage[]): void {
  if (typeof window === "undefined") return;
  try {
    if (messages.length === 0) {
      window.sessionStorage.removeItem(STORAGE_KEY);
      return;
    }
    window.sessionStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(messages.slice(-MAX_STORED_MESSAGES))
    );
  } catch {
    // Storage can be blocked (private mode); chat still works in memory.
  }
}

function toHistory(messages: ChatMessage[]): AssistantHistoryMessage[] {
  return messages
    .filter((message) => !message.isError && message.content.trim().length > 0)
    .slice(-ASSISTANT_HISTORY_MAX_MESSAGES)
    .map((message) => ({
      role: message.role,
      content: message.content.slice(0, ASSISTANT_HISTORY_CONTENT_MAX_LENGTH),
    }));
}

function errorMessageFor(error: unknown): string {
  if (error instanceof ApiClientError) {
    if (error.status === 429) {
      return error.message ||
        "You are sending messages too quickly. Please wait a minute and try again.";
    }
    if (error.status === 502 || error.code === "AI_UNAVAILABLE") {
      return (
        error.message ||
        "Assistant is temporarily busy. Try using Search & Filters while I recover."
      );
    }
    return error.message || "The assistant could not answer that right now.";
  }
  return "Could not reach the assistant. Please check your connection and try again.";
}

interface BechedawAssistantProps {
  className?: string;
}

/**
 * Floating Bechedaw Assistant drawer (FR-057 to FR-061). Grounded replies and
 * listing cards come from the backend only; conversation history is kept per
 * browser session in sessionStorage and capped when sent to the API.
 */
export function BechedawAssistant({ className }: BechedawAssistantProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [retryMessage, setRetryMessage] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  const listRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const launcherRef = useRef<HTMLButtonElement | null>(null);

  // Restore this browser session's chat once on mount.
  useEffect(() => {
    setMessages(loadStoredMessages());
    setHydrated(true);
  }, []);

  // Persist the latest conversation for the browser session.
  useEffect(() => {
    if (!hydrated) return;
    persistMessages(messages);
  }, [messages, hydrated]);

  // Keep the newest message in view.
  useEffect(() => {
    if (!isOpen) return;
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [isOpen, messages, isSending]);

  // Focus the composer when the drawer opens.
  useEffect(() => {
    if (!isOpen) return;
    const timer = window.setTimeout(() => {
      textareaRef.current?.focus({ preventScroll: true });
    }, 50);
    return () => window.clearTimeout(timer);
  }, [isOpen]);

  const closeDrawer = useCallback(() => {
    setIsOpen(false);
    launcherRef.current?.focus({ preventScroll: true });
  }, []);

  // Close on Escape.
  useEffect(() => {
    if (!isOpen) return;
    function onKeyDown(event: globalThis.KeyboardEvent): void {
      if (event.key === "Escape") {
        closeDrawer();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, closeDrawer]);

  const requestReply = useCallback(
    async (text: string, baseMessages: ChatMessage[]): Promise<void> => {
      const history = toHistory(baseMessages);
      setIsSending(true);
      setRetryMessage(null);

      try {
        const response = await askAssistant({ message: text, history });
        setMessages((previous) => [
          ...previous,
          {
            id: createMessageId(),
            role: "assistant",
            content: response.reply,
            recommendedListings:
              response.recommendedListings?.length > 0
                ? response.recommendedListings
                : undefined,
          },
        ]);
      } catch (error) {
        setMessages((previous) => [
          ...previous,
          {
            id: createMessageId(),
            role: "assistant",
            content: errorMessageFor(error),
            isError: true,
          },
        ]);
        setRetryMessage(text);
      } finally {
        setIsSending(false);
      }
    },
    []
  );

  const sendText = useCallback(
    (rawText: string): void => {
      const text = rawText.trim();
      if (!text || isSending) return;
      if (text.length > ASSISTANT_MESSAGE_MAX_LENGTH) return;

      const baseMessages = messages;
      setMessages((previous) => [
        ...previous,
        { id: createMessageId(), role: "user", content: text },
      ]);
      setInput("");
      setRetryMessage(null);
      void requestReply(text, baseMessages);
    },
    [isSending, messages, requestReply]
  );

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    sendText(input);
  }

  function handleComposerKeyDown(
    event: KeyboardEvent<HTMLTextAreaElement>
  ): void {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      sendText(input);
    }
  }

  function handleRetry(): void {
    if (!retryMessage || isSending) return;
    const trimmedError = messages.filter(
      (message, index) =>
        !(index === messages.length - 1 && message.isError)
    );
    const last = trimmedError[trimmedError.length - 1];
    const baseMessages =
      last && last.role === "user" && last.content === retryMessage
        ? trimmedError.slice(0, -1)
        : trimmedError;
    setMessages(trimmedError);
    void requestReply(retryMessage, baseMessages);
  }

  function handleNewChat(): void {
    if (isSending) return;
    setMessages([]);
    setRetryMessage(null);
    setInput("");
    textareaRef.current?.focus({ preventScroll: true });
  }

  const lastMessage = messages[messages.length - 1];
  const showRetry =
    Boolean(retryMessage) && lastMessage?.isError === true && !isSending;
  const isNearLimit = input.length >= ASSISTANT_MESSAGE_MAX_LENGTH - 100;

  return (
    <div className={cn("pointer-events-none fixed inset-0 z-40", className)}>
      {isOpen ? (
        <section
          id="bechedaw-assistant-panel"
          role="dialog"
          aria-label="Bechedaw Assistant"
          className="pointer-events-auto fixed inset-x-3 bottom-3 z-50 flex max-h-[min(640px,calc(100dvh-1.5rem))] flex-col overflow-hidden rounded-3xl border border-border bg-card shadow-2xl sm:inset-x-auto sm:bottom-6 sm:right-6 sm:w-[400px]"
        >
          <header className="flex items-center gap-3 border-b border-border bg-primary px-4 py-3 text-primary-foreground">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-white/15">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="truncate text-sm font-bold">Bechedaw Assistant</h2>
              <p className="truncate text-[11px] text-primary-foreground/80">
                Answers from live public listings
              </p>
            </div>
            {messages.length > 0 ? (
              <button
                type="button"
                onClick={handleNewChat}
                disabled={isSending}
                aria-label="Start a new chat"
                title="New chat"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-primary-foreground/90 transition-colors hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : null}
            <button
              type="button"
              onClick={closeDrawer}
              aria-label="Close assistant"
              title="Close"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-primary-foreground/90 transition-colors hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </header>

          <div
            ref={listRef}
            aria-live="polite"
            aria-relevant="additions"
            className="flex-1 space-y-3 overflow-y-auto px-4 py-4"
          >
            {messages.length === 0 && !isSending ? (
              <div className="space-y-4">
                <div className="rounded-2xl rounded-bl-md border border-border bg-card-muted px-3.5 py-3 text-sm leading-relaxed text-foreground">
                  <p className="font-semibold">Hi! I&apos;m Bechedaw Assistant.</p>
                  <p className="mt-1 text-muted">
                    Ask me to find a product from live listings, or ask how
                    buying, escrow, refunds, and selling work on Bechedaw.
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
                    Try asking
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {SUGGESTIONS.map((suggestion) => (
                      <button
                        key={suggestion}
                        type="button"
                        onClick={() => sendText(suggestion)}
                        className="rounded-full border border-border bg-card px-3 py-1.5 text-left text-xs font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-primary/[0.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                      >
                        {suggestion}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : null}

            {messages.map((message) => {
              if (message.role === "user") {
                return (
                  <div key={message.id} className="flex justify-end">
                    <p className="max-w-[85%] whitespace-pre-wrap break-words rounded-2xl rounded-br-md bg-primary px-3.5 py-2.5 text-sm leading-relaxed text-primary-foreground">
                      {message.content}
                    </p>
                  </div>
                );
              }

              return (
                <div key={message.id} className="flex justify-start">
                  <div className="w-full max-w-[92%] space-y-2">
                    <div
                      className={cn(
                        "flex items-start gap-2 whitespace-pre-wrap break-words rounded-2xl rounded-bl-md border px-3.5 py-2.5 text-sm leading-relaxed",
                        message.isError
                          ? "border-red-200 bg-red-50 text-red-800"
                          : "border-border bg-card-muted text-foreground"
                      )}
                    >
                      {message.isError ? (
                        <AlertCircle
                          className="mt-0.5 h-4 w-4 shrink-0"
                          aria-hidden="true"
                        />
                      ) : null}
                      <div className="min-w-0 space-y-2">
                        <p>{message.content}</p>
                        {message.isError &&
                        showRetry &&
                        message.id === lastMessage?.id ? (
                          <div className="flex flex-wrap items-center gap-2 pt-1">
                            <button
                              type="button"
                              onClick={handleRetry}
                              className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                            >
                              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                              Try again
                            </button>
                            <Link
                              href="/browse"
                              onClick={closeDrawer}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-800 transition-colors hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-300"
                            >
                              Search &amp; Filters
                            </Link>
                          </div>
                        ) : null}
                      </div>
                    </div>

                    {message.recommendedListings &&
                    message.recommendedListings.length > 0 ? (
                      <ul className="space-y-2">
                        {message.recommendedListings.map((listing) => (
                          <AssistantListingCardItem
                            key={listing.id}
                            listing={listing}
                            onNavigate={closeDrawer}
                          />
                        ))}
                      </ul>
                    ) : null}
                  </div>
                </div>
              );
            })}

            {isSending ? (
              <div className="flex justify-start" role="status" aria-live="polite">
                <div className="inline-flex items-center gap-2 rounded-2xl rounded-bl-md border border-border bg-card-muted px-3.5 py-2.5 text-sm text-muted">
                  <Loader2 className="h-4 w-4 animate-spin text-primary" aria-hidden="true" />
                  Checking live listings…
                </div>
              </div>
            ) : null}
          </div>

          <form
            onSubmit={handleSubmit}
            className="border-t border-border bg-card p-3"
          >
            <div className="flex items-end gap-2">
              <label htmlFor="bechedaw-assistant-input" className="sr-only">
                Message Bechedaw Assistant
              </label>
              <textarea
                id="bechedaw-assistant-input"
                ref={textareaRef}
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={handleComposerKeyDown}
                rows={1}
                maxLength={ASSISTANT_MESSAGE_MAX_LENGTH}
                placeholder="Ask about a product or how Bechedaw works…"
                disabled={isSending}
                className="max-h-28 min-h-11 flex-1 resize-none rounded-2xl border border-border bg-background px-3 py-2.5 text-sm text-foreground placeholder:text-muted focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/15 disabled:cursor-not-allowed disabled:opacity-60"
              />
              <button
                type="submit"
                disabled={isSending || input.trim().length === 0}
                aria-label="Send message"
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-sm transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/30 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isSending ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Send className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
            <div className="mt-2 flex items-center justify-between gap-2 px-0.5">
              <p className="text-[11px] text-muted">
                Enter to send · Shift+Enter for a new line
              </p>
              {isNearLimit ? (
                <p
                  className={cn(
                    "text-[11px] font-medium tabular-nums",
                    input.length >= ASSISTANT_MESSAGE_MAX_LENGTH
                      ? "text-danger"
                      : "text-muted"
                  )}
                >
                  {input.length}/{ASSISTANT_MESSAGE_MAX_LENGTH}
                </p>
              ) : null}
            </div>
          </form>
        </section>
      ) : (
        <button
          ref={launcherRef}
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="Open Bechedaw Assistant"
          aria-expanded={false}
          aria-controls="bechedaw-assistant-panel"
          className="pointer-events-auto fixed bottom-4 right-4 z-50 inline-flex h-12 items-center gap-2 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/25 transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/30 sm:bottom-6 sm:right-6 sm:h-14 sm:px-5"
        >
          <MessageCircle className="h-5 w-5" aria-hidden="true" />
          <span className="hidden sm:inline">Ask Bechedaw</span>
          <span className="sr-only sm:hidden">Ask Bechedaw</span>
        </button>
      )}
    </div>
  );
}
