interface ErrorBarProps {
  message: string;
  onDismiss: () => void;
}

export function ErrorBar({ message, onDismiss }: ErrorBarProps) {
  return (
    <div className="error-bar" role="alert">
      <span>{message}</span>
      <button
        type="button"
        onClick={onDismiss}
        className="error-dismiss"
        aria-label="Dismiss error"
      >
        &times;
      </button>
    </div>
  );
}
