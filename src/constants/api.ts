/**
 * API endpoints and wire-format constants.
 */

export const API = {
  DRIVE_LOAD: "/api/drive/load",
  AGENT_CHAT: "/api/agent/chat",
} as const;

export const SSE = {
  DONE_MARKER: "[DONE]",
  DATA_PREFIX: "data: ",
} as const;
