interface CitationProps {
  filename: string;
  link?: string;
}

function FileIcon() {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      aria-hidden
    >
      <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
      <path d="M14 2v6h6" />
    </svg>
  );
}

export function Citation({ filename, link }: CitationProps) {
  const inner = (
    <>
      <FileIcon />
      {filename}
    </>
  );

  if (link?.trim()) {
    return (
      <a
        href={link}
        target="_blank"
        rel="noopener noreferrer"
        className="citation citation-link"
      >
        {inner}
      </a>
    );
  }

  return <span className="citation">{inner}</span>;
}
