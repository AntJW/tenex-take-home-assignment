export interface DriveItemChipProps {
  /** Display name for the file or folder. */
  displayName: string;
  /** URL for the link (file or folder). */
  link: string;
  /** True for folder icon, false for file icon. */
  isFolder: boolean;
}

function FolderIcon() {
  return (
    <svg
      width="13"
      height="13"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden
    >
      <path d="M22 19a2 2 0 01-2 2H4a2 2 0 01-2-2V5a2 2 0 012-2h3l2 3h9a2 2 0 012 2z" />
    </svg>
  );
}

function FileIcon() {
  return (
    <svg
      width="13"
      height="13"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden
    >
      <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
      <path d="M14 2v6h6" />
    </svg>
  );
}

export function FileList({ displayName, link, isFolder }: DriveItemChipProps) {
  if (!link.trim()) return null;

  return (
    <div className="file-list">
      <div className="file-chips">
        <a
          href={link}
          target="_blank"
          rel="noopener noreferrer"
          className="file-chip file-chip-link"
        >
          {isFolder ? <FolderIcon /> : <FileIcon />}
          {displayName}
        </a>
      </div>
    </div>
  );
}
