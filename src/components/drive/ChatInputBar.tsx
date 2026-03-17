import type { FormEventHandler } from "react";

interface ChatInputBarProps {
  value: string;
  sending: boolean;
  onChange: (value: string) => void;
  onSubmit: FormEventHandler<HTMLFormElement>;
  onStop?: () => void;
  inputRef?: React.RefObject<HTMLInputElement | null>;
}

function SendIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden
    >
      <path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" />
    </svg>
  );
}

function StopIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden
    >
      <rect x="6" y="6" width="12" height="12" rx="1" />
    </svg>
  );
}

export function ChatInputBar({
  value,
  sending,
  onChange,
  onSubmit,
  onStop,
  inputRef,
}: ChatInputBarProps) {
  const canSubmit = Boolean(value.trim()) && !sending;

  return (
    <form className="chat-input-bar" onSubmit={onSubmit}>
      <input
        ref={inputRef}
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Ask a question about the files..."
        className="chat-input"
        disabled={sending}
        aria-label="Chat message"
      />
      {sending ? (
        <button
          type="button"
          onClick={onStop}
          className="btn-send btn-send-stop"
          aria-label="Stop generating"
        >
          <StopIcon />
        </button>
      ) : (
        <button type="submit" disabled={!canSubmit} className="btn-send" aria-label="Send message">
          <SendIcon />
        </button>
      )}
    </form>
  );
}
