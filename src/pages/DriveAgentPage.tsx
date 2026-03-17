import { useState, useRef, useEffect, useCallback } from "react";
import type { FormEventHandler } from "react";
import { useNavigate } from "react-router";
import { useAuth } from "../context/AuthContext";
import { useDriveFolder, useAgentChat } from "../hooks";
import { ROUTES } from "../constants/routes";
import {
  AgentHeader,
  FolderBar,
  FileList,
  ErrorBar,
  ChatEmpty,
  ChatInputBar,
} from "../components/drive";
import {
  MessageBubble,
  AgentIcon,
  FormattedMessage,
  TypingIndicator,
} from "../components/chat";

function UserIcon({ user }: { user: { picture?: string } | null }) {
  if (user?.picture) {
    return <img src={user.picture} alt="" referrerPolicy="no-referrer" />;
  }
  return <span>You</span>;
}

export default function DriveAgentPage() {
  const { user, accessToken, logout } = useAuth();
  const navigate = useNavigate();

  const [driveUrl, setDriveUrl] = useState("");
  const [inputValue, setInputValue] = useState("");

  const drive = useDriveFolder({
    driveUrl,
    accessToken,
    googleId: user?.googleId,
  });

  const chat = useAgentChat({
    googleId: user?.googleId,
    driveUrl,
  });

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const chatInputRef = useRef<HTMLInputElement>(null);

  const loadFolder = useCallback(() => {
    chat.clearMessages();
    drive.loadFolder();
  }, [chat, drive]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chat.messages, chat.streamingContent]);

  useEffect(() => {
    if (drive.folderId) chatInputRef.current?.focus();
  }, [drive.folderId]);

  const handleSignOut = useCallback(() => {
    logout();
    navigate(ROUTES.SIGN_IN);
  }, [logout, navigate]);

  const handleSubmit: FormEventHandler<HTMLFormElement> = useCallback(
    (e) => {
      e.preventDefault();
      const trimmed = inputValue.trim();
      if (!trimmed) return;
      chat.sendMessage(trimmed, chat.messages);
      setInputValue("");
    },
    [chat, inputValue]
  );

  const showEmpty =
    chat.messages.length === 0 && !chat.streamingContent;
  const showDriveError = drive.error;
  const showChatError = chat.error;
  const errorMessage = showDriveError ?? showChatError ?? null;
  const clearError = showDriveError ? drive.clearError : chat.clearError;

  return (
    <div className="agent-page">
      <AgentHeader user={user} onSignOut={handleSignOut} />

      <FolderBar
        driveUrl={driveUrl}
        loading={drive.loading}
        onDriveUrlChange={setDriveUrl}
        onLoad={loadFolder}
      />

      {drive.folderId && driveUrl.trim() ? (
        <FileList
          displayName={
            drive.folderName ??
            (drive.files.length === 1 ? drive.files[0].name : "Folder")
          }
          link={driveUrl.trim()}
          isFolder={drive.files.length !== 1}
        />
      ) : null}

      {errorMessage ? (
        <ErrorBar message={errorMessage} onDismiss={clearError} />
      ) : null}

      <div className="chat-messages">
        {showEmpty ? (
          <ChatEmpty hasFolder={Boolean(drive.folderId)} />
        ) : null}

        {chat.messages.map((msg, i) => (
          <MessageBubble
            key={`msg-${i}-${msg.role}-${msg.content.slice(0, 30)}`}
            message={msg}
            displayName={msg.role === "user" ? (user?.name ?? "You") : "Agent"}
            icon={
              msg.role === "user" ? (
                <UserIcon user={user} />
              ) : (
                <AgentIcon />
              )
            }
          />
        ))}

        {chat.sending && chat.streamingContent ? (
          <div className="message message-assistant">
            <div className="message-icon">
              <AgentIcon />
            </div>
            <div className="message-body">
              <span className="message-role">Agent</span>
              <FormattedMessage content={chat.streamingContent} />
            </div>
          </div>
        ) : null}

        {chat.sending && !chat.streamingContent ? <TypingIndicator /> : null}

        <div ref={messagesEndRef} />
      </div>

      {drive.folderId ? (
        <ChatInputBar
          inputRef={chatInputRef}
          value={inputValue}
          onChange={setInputValue}
          sending={chat.sending}
          onSubmit={handleSubmit}
          onStop={chat.stopRequest}
        />
      ) : null}
    </div>
  );
}
