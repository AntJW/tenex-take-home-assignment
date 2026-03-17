/**
 * Types for Drive Agent API and UI.
 */

export interface FileInfo {
  name: string;
  mimeType: string;
}

export type MessageRole = "user" | "assistant";

export interface ChatMessage {
  role: MessageRole;
  content: string;
}

export interface LoadDriveFolderResult {
  folderId: string;
  files: FileInfo[];
  /** Display name for the folder when loaded by folder URL. */
  folderName?: string;
}
