import type { ReactNode } from "react";
import { FormattedMessage } from "./FormattedMessage";
import type { ChatMessage as ChatMessageType } from "../../types";

interface MessageBubbleProps {
  message: ChatMessageType;
  displayName: string;
  icon: ReactNode;
}

export function MessageBubble({ message, displayName, icon }: MessageBubbleProps) {
  return (
    <div className={`message message-${message.role}`}>
      <div className="message-icon">{icon}</div>
      <div className="message-body">
        <span className="message-role">{displayName}</span>
        <FormattedMessage content={message.content} />
      </div>
    </div>
  );
}
