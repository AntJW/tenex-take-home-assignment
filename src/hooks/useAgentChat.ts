import { useState, useRef, useCallback } from "react";
import { sendChatMessage as sendChatMessageApi } from "../api/driveAgentApi";
import { getErrorMessage, isAbortError } from "../utils/error";
import type { ChatMessage } from "../types";

export interface UseAgentChatParams {
  googleId: string | undefined;
  driveUrl: string;
}

export interface UseAgentChatResult {
  messages: ChatMessage[];
  streamingContent: string;
  sending: boolean;
  error: string | null;
  clearError: () => void;
  sendMessage: (content: string, history: ChatMessage[]) => Promise<void>;
  stopRequest: () => void;
  clearMessages: () => void;
}

const EMPTY_RESPONSE = "No response generated.";

export function useAgentChat(params: UseAgentChatParams): UseAgentChatResult {
  const { googleId, driveUrl } = params;
  const abortRef = useRef<AbortController | null>(null);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [streamingContent, setStreamingContent] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const clearError = useCallback(() => setError(null), []);
  const clearMessages = useCallback(() => setMessages([]), []);
  const stopRequest = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  const sendMessage = useCallback(
    async (content: string, history: ChatMessage[]) => {
      const trimmed = content.trim();
      if (!trimmed || sending) return;

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      const userMsg: ChatMessage = { role: "user", content: trimmed };
      const updated = [...history, userMsg];
      setMessages(updated);
      setStreamingContent("");
      setError(null);
      setSending(true);

      let accumulated = "";

      try {
        await sendChatMessageApi(
          {
            message: trimmed,
            googleId,
            history,
            driveUrl: driveUrl.trim() || undefined,
          },
          {
            signal: controller.signal,
            onToken: (token) => {
              accumulated += token;
              setStreamingContent(accumulated);
            },
          }
        );

        const finalContent = accumulated || EMPTY_RESPONSE;
        setMessages((prev) => [...prev, { role: "assistant", content: finalContent }]);
      } catch (err) {
        if (isAbortError(err)) return;
        setError(getErrorMessage(err));
        if (accumulated) {
          setMessages((prev) => [...prev, { role: "assistant", content: accumulated }]);
        }
      } finally {
        setStreamingContent("");
        setSending(false);
      }
    },
    [googleId, driveUrl, sending]
  );

  return {
    messages,
    streamingContent,
    sending,
    error,
    clearError,
    sendMessage,
    stopRequest,
    clearMessages,
  };
}
