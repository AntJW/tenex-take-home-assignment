/**
 * API client for Drive Agent: load folder and streaming chat.
 * Keeps fetch/SSE logic in one place for modularity and testability.
 */

import { API, SSE } from "../constants/api";
import type { ChatMessage, FileInfo, LoadDriveFolderResult } from "../types";

export type { FileInfo, ChatMessage, LoadDriveFolderResult };

export interface LoadDriveFolderParams {
  driveUrl: string;
  accessToken: string | null;
  googleId: string | undefined;
}

export interface SendChatParams {
  message: string;
  googleId: string | undefined;
  history: ChatMessage[];
  driveUrl?: string;
}

export interface SendChatOptions {
  signal?: AbortSignal;
  onToken: (token: string) => void;
}

function parseJsonResponse(res: Response): Promise<Record<string, unknown>> {
  return res.text().then((text) => {
    try {
      return JSON.parse(text) as Record<string, unknown>;
    } catch {
      throw new Error(
        res.ok
          ? "Server returned an invalid response"
          : `Server error (${res.status}). Is the API server running?`
      );
    }
  });
}

function assertLoadResponse(
  data: Record<string, unknown>
): asserts data is { folderId: string; files: FileInfo[]; folderName?: string } {
  if (
    typeof data.folderId !== "string" ||
    !Array.isArray(data.files) ||
    data.files.some(
      (f: unknown) =>
        typeof f !== "object" ||
        f == null ||
        typeof (f as FileInfo).name !== "string" ||
        typeof (f as FileInfo).mimeType !== "string"
    )
  ) {
    throw new Error("Server returned an invalid response");
  }
}

/**
 * Load a Google Drive folder by URL. Returns folder id and file list.
 */
export async function loadDriveFolder(
  params: LoadDriveFolderParams
): Promise<LoadDriveFolderResult> {
  const res = await fetch(API.DRIVE_LOAD, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      driveUrl: params.driveUrl.trim(),
      accessToken: params.accessToken,
      googleId: params.googleId,
    }),
  });

  const data = await parseJsonResponse(res);
  if (!res.ok) {
    const msg = typeof data.error === "string" ? data.error : "Failed to load folder";
    throw new Error(msg);
  }

  assertLoadResponse(data);
  const folderName =
    typeof data.folderName === "string" ? data.folderName : undefined;
  return {
    folderId: data.folderId,
    files: data.files,
    ...(folderName !== undefined && { folderName }),
  };
}

interface SSELinePayload {
  error?: string;
  token?: string;
}

async function readSSEStream(
  response: Response,
  onToken: (token: string) => void
): Promise<void> {
  const reader = response.body?.getReader();
  if (!reader) throw new Error("No response body");

  const decoder = new TextDecoder();
  let buffer = "";

  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";

    for (const line of lines) {
      if (!line.startsWith(SSE.DATA_PREFIX)) continue;
      const payload = line.slice(SSE.DATA_PREFIX.length).trim();
      if (payload === SSE.DONE_MARKER) return;
      try {
        const parsed = JSON.parse(payload) as SSELinePayload;
        if (parsed.error) throw new Error(parsed.error);
        if (typeof parsed.token === "string") onToken(parsed.token);
      } catch (e) {
        if (e instanceof SyntaxError) continue;
        throw e;
      }
    }
  }
}

/**
 * Send a chat message and stream the assistant response via onToken.
 */
export async function sendChatMessage(
  params: SendChatParams,
  options: SendChatOptions
): Promise<void> {
  const res = await fetch(API.AGENT_CHAT, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      message: params.message,
      googleId: params.googleId,
      history: params.history,
      driveUrl: params.driveUrl ?? undefined,
    }),
    signal: options.signal,
  });

  if (!res.ok) {
    const text = await res.text();
    let errMsg = `Server error (${res.status})`;
    try {
      const data = JSON.parse(text) as { error?: string };
      if (typeof data.error === "string") errMsg = data.error;
    } catch {
      // use default
    }
    throw new Error(errMsg);
  }

  await readSSEStream(res, options.onToken);
}
