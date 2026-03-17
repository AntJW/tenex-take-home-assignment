import { AgentIcon } from "./AgentIcon";

export function TypingIndicator() {
  return (
    <div className="message message-assistant">
      <div className="message-icon">
        <AgentIcon />
      </div>
      <div className="message-body">
        <span className="message-role">Agent</span>
        <div className="typing-dots" aria-busy="true" aria-live="polite">
          <span />
          <span />
          <span />
        </div>
      </div>
    </div>
  );
}
