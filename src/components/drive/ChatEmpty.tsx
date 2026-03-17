interface ChatEmptyProps {
  hasFolder: boolean;
}

function ChatIcon() {
  return (
    <svg
      width="40"
      height="40"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1"
      opacity="0.25"
      aria-hidden
    >
      <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" />
    </svg>
  );
}

export function ChatEmpty({ hasFolder }: ChatEmptyProps) {
  return (
    <div className="chat-empty">
      {hasFolder ? (
        <p>Files loaded successfully. Ask a question below.</p>
      ) : (
        <>
          <ChatIcon />
          <p>
            Paste a Google Drive folder link above to start a conversation about
            its contents.
          </p>
        </>
      )}
    </div>
  );
}
