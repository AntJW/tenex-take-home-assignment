interface FolderBarProps {
  driveUrl: string;
  loading: boolean;
  onDriveUrlChange: (value: string) => void;
  onLoad: () => void;
}

export function FolderBar({
  driveUrl,
  loading,
  onDriveUrlChange,
  onLoad,
}: FolderBarProps) {
  const canLoad = Boolean(driveUrl.trim()) && !loading;

  return (
    <div className="folder-bar">
      <input
        type="url"
        value={driveUrl}
        onChange={(e) => onDriveUrlChange(e.target.value)}
        placeholder="Paste a Google Drive folder link..."
        className="folder-input"
        onKeyDown={(e) => e.key === "Enter" && onLoad()}
        aria-label="Google Drive folder URL"
        disabled={loading}
      />
      <button
        type="button"
        onClick={onLoad}
        disabled={!canLoad}
        className="btn-primary"
      >
        {loading ? "Loading..." : "Load"}
      </button>
    </div>
  );
}
