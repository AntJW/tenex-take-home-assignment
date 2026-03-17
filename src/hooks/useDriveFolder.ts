import { useState, useCallback } from "react";
import { loadDriveFolder as loadDriveFolderApi } from "../api/driveAgentApi";
import { getErrorMessage } from "../utils/error";
import type { FileInfo } from "../types";

export interface UseDriveFolderParams {
  driveUrl: string;
  accessToken: string | null;
  googleId: string | undefined;
}

export interface UseDriveFolderResult {
  folderId: string | null;
  /** Display name for the loaded folder when provided by the API. */
  folderName: string | null;
  files: FileInfo[];
  loading: boolean;
  error: string | null;
  clearError: () => void;
  loadFolder: () => Promise<void>;
  reset: () => void;
}

export function useDriveFolder(params: UseDriveFolderParams): UseDriveFolderResult {
  const { driveUrl, accessToken, googleId } = params;

  const [folderId, setFolderId] = useState<string | null>(null);
  const [folderName, setFolderName] = useState<string | null>(null);
  const [files, setFiles] = useState<FileInfo[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const clearError = useCallback(() => setError(null), []);

  const reset = useCallback(() => {
    setFolderId(null);
    setFolderName(null);
    setFiles([]);
    setError(null);
  }, []);

  const loadFolder = useCallback(async () => {
    const trimmed = driveUrl.trim();
    if (!trimmed) return;

    setLoading(true);
    setError(null);
    setFolderId(null);
    setFolderName(null);
    setFiles([]);

    try {
      const result = await loadDriveFolderApi({
        driveUrl: trimmed,
        accessToken,
        googleId,
      });
      setFolderId(result.folderId);
      setFolderName(result.folderName ?? null);
      setFiles(result.files);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [driveUrl, accessToken, googleId]);

  return {
    folderId,
    folderName,
    files,
    loading,
    error,
    clearError,
    loadFolder,
    reset,
  };
}
