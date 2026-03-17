import type { FormEventHandler } from "react";

interface ChatInputBarProps {
  value: string;
  sending: boolean;
  onChange: (value: string) => void;
  onSubmit: FormEventHandler<HTMLFormElement>;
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

export function ChatInputBar({
  value,
  sending,
  onChange,
  onSubmit,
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
      <button type="submit" disabled={!canSubmit} className="btn-send" aria-label="Send message">
        <SendIcon />
      </button>
    </form>
  );
}
