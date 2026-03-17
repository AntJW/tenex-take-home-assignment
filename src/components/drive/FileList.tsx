import type { FileInfo } from "../../types";

interface FileListProps {
  files: FileInfo[];
}

function FileChipIcon() {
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

export function FileList({ files }: FileListProps) {
  if (files.length === 0) return null;

  const label = `${files.length} file${files.length !== 1 ? "s" : ""} loaded`;

  return (
    <div className="file-list">
      <span className="file-count">{label}</span>
      <div className="file-chips">
        {files.map((file, i) => (
          <span
            key={file.name ? `file-${i}-${file.name}` : `file-${i}`}
            className="file-chip"
          >
            <FileChipIcon />
            {file.name}
          </span>
        ))}
      </div>
    </div>
  );
}
