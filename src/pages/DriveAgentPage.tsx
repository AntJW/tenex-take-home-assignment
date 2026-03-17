import { useState, useRef, useEffect, useCallback } from "react";
import type { SubmitEventHandler } from "react";
import { useNavigate } from "react-router";
import { useAuth } from "../context/AuthContext";

interface Message {
  role: "user" | "assistant";
  content: string;
}

interface FileInfo {
  name: string;
  mimeType: string;
}

function Citation({ filename, link }: { filename: string; link?: string }) {
  const inner = (
    <>
      <svg
        width="12"
        height="12"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
      >
        <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
        <path d="M14 2v6h6" />
      </svg>
      {filename}
    </>
  );
  if (link) {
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

const CITATION_PATTERN = /(\[Source:\s*[^\]]+\](?:\([^)]+\))?)/g;
const CITATION_WITH_LINK = /^\[Source:\s*([^\]]+)\]\(([^)]+)\)$/;
const CITATION_NO_LINK = /^\[Source:\s*([^\]]+)\]$/;

function FormattedMessage({ content }: { content: string }) {
  const parts = content.split(CITATION_PATTERN);
  return (
    <div className="message-text">
      {parts.map((part, i) => {
        const withLink = part.match(CITATION_WITH_LINK);
        if (withLink)
          return (
            <Citation
              key={i}
              filename={withLink[1].trim()}
              link={withLink[2].trim()}
            />
          );
        const noLink = part.match(CITATION_NO_LINK);
        if (noLink)
          return <Citation key={i} filename={noLink[1].trim()} />;
        return <span key={i}>{part}</span>;
      })}
    </div>
  );
}

export default function DriveAgentPage() {
  const { user, accessToken, logout } = useAuth();
  const navigate = useNavigate();

  const [driveUrl, setDriveUrl] = useState("");
  const [folderId, setFolderId] = useState<string | null>(null);
  const [files, setFiles] = useState<FileInfo[]>([]);
  const [loading, setLoading] = useState(false);

  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [streamingContent, setStreamingContent] = useState("");
  const [error, setError] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const chatInputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, streamingContent]);

  useEffect(() => {
    if (folderId) chatInputRef.current?.focus();
  }, [folderId]);

  const loadFolder = async () => {
    if (!driveUrl.trim()) return;
    setLoading(true);
    setError(null);
    setMessages([]);
    setFolderId(null);
    setFiles([]);

    try {
      const res = await fetch("/api/drive/load", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ driveUrl, accessToken, googleId: user?.googleId }),
      });
      const text = await res.text();
      let data: Record<string, unknown>;
      try {
        data = JSON.parse(text);
      } catch {
        throw new Error(
          res.ok ? "Server returned an invalid response" : `Server error (${res.status}). Is the API server running?`,
        );
      }
      if (!res.ok) throw new Error((data.error as string) || "Failed to load folder");
      setFolderId(data.folderId as string);
      setFiles(data.files as FileInfo[]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load folder");
    } finally {
      setLoading(false);
    }
  };

  const readSSEStream = useCallback(async (response: Response, onToken: (token: string) => void) => {
    const reader = response.body?.getReader();
    if (!reader) throw new Error("No response body");

    const decoder = new TextDecoder();
    let buffer = "";

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";

      for (const line of lines) {
        if (!line.startsWith("data: ")) continue;
        const payload = line.slice(6).trim();
        if (payload === "[DONE]") return;
        try {
          const parsed = JSON.parse(payload);
          if (parsed.error) throw new Error(parsed.error);
          if (parsed.token) onToken(parsed.token);
        } catch (e) {
          if (e instanceof SyntaxError) continue;
          throw e;
        }
      }
    }
  }, []);

  const sendMessage: SubmitEventHandler<HTMLFormElement> = async (e) => {
    e.preventDefault();
    if (!input.trim() || !folderId || sending) return;

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    const userMsg: Message = { role: "user", content: input.trim() };
    const updated = [...messages, userMsg];
    setMessages(updated);
    setInput("");
    setSending(true);
    setStreamingContent("");
    setError(null);

    let accumulated = "";

    try {
      const res = await fetch("/api/agent/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: userMsg.content,
          googleId: user?.googleId,
          history: messages,
          driveUrl: driveUrl.trim() || undefined,
        }),
        signal: controller.signal,
      });

      if (!res.ok) {
        const text = await res.text();
        let errMsg = `Server error (${res.status})`;
        try {
          const data = JSON.parse(text);
          errMsg = (data.error as string) || errMsg;
        } catch { /* use default */ }
        throw new Error(errMsg);
      }

      await readSSEStream(res, (token) => {
        accumulated += token;
        setStreamingContent(accumulated);
      });

      const finalContent = accumulated || "No response generated.";
      setMessages([...updated, { role: "assistant", content: finalContent }]);
      setStreamingContent("");
    } catch (err) {
      if ((err as Error).name === "AbortError") return;
      setError(err instanceof Error ? err.message : "Failed to send message");
      if (accumulated) {
        setMessages([...updated, { role: "assistant", content: accumulated }]);
        setStreamingContent("");
      }
    } finally {
      setSending(false);
    }
  };

  const handleSignOut = () => {
    logout();
    navigate("/sign-in");
  };

  return (
    <div className="agent-page">
      <header className="agent-header">
        <div className="header-brand">
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          >
            <path d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
          </svg>
          <span>Drive Agent</span>
        </div>
        <div className="header-user">
          {user?.picture && (
            <img
              src={user.picture}
              alt=""
              className="avatar"
              referrerPolicy="no-referrer"
            />
          )}
          <span className="user-name">{user?.name}</span>
          <button onClick={handleSignOut} className="btn-ghost">
            Sign out
          </button>
        </div>
      </header>

      <div className="folder-bar">
        <input
          type="url"
          value={driveUrl}
          onChange={(e) => setDriveUrl(e.target.value)}
          placeholder="Paste a Google Drive folder link..."
          className="folder-input"
          onKeyDown={(e) => e.key === "Enter" && loadFolder()}
        />
        <button
          onClick={loadFolder}
          disabled={loading || !driveUrl.trim()}
          className="btn-primary"
        >
          {loading ? "Loading..." : "Load"}
        </button>
      </div>

      {files.length > 0 && (
        <div className="file-list">
          <span className="file-count">
            {files.length} file{files.length !== 1 ? "s" : ""} loaded
          </span>
          <div className="file-chips">
            {files.map((f, i) => (
              <span key={i} className="file-chip">
                <svg
                  width="13"
                  height="13"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
                  <path d="M14 2v6h6" />
                </svg>
                {f.name}
              </span>
            ))}
          </div>
        </div>
      )}

      {error && (
        <div className="error-bar">
          <span>{error}</span>
          <button onClick={() => setError(null)} className="error-dismiss">
            &times;
          </button>
        </div>
      )}

      <div className="chat-messages">
        {messages.length === 0 && !streamingContent && (
          <div className="chat-empty">
            {folderId ? (
              <p>Files loaded successfully. Ask a question below.</p>
            ) : (
              <>
                <svg
                  width="40"
                  height="40"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1"
                  opacity="0.25"
                >
                  <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" />
                </svg>
                <p>
                  Paste a Google Drive folder link above to start a conversation
                  about its contents.
                </p>
              </>
            )}
          </div>
        )}

        {messages.map((msg, i) => (
          <div key={i} className={`message message-${msg.role}`}>
            <div className="message-icon">
              {msg.role === "user" ? (
                user?.picture ? (
                  <img src={user.picture} alt="" referrerPolicy="no-referrer" />
                ) : (
                  <span>You</span>
                )
              ) : (
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <circle cx="12" cy="12" r="3" />
                  <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />
                </svg>
              )}
            </div>
            <div className="message-body">
              <span className="message-role">
                {msg.role === "user" ? user?.name || "You" : "Agent"}
              </span>
              <FormattedMessage content={msg.content} />
            </div>
          </div>
        ))}

        {sending && streamingContent && (
          <div className="message message-assistant">
            <div className="message-icon">
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <circle cx="12" cy="12" r="3" />
                <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />
              </svg>
            </div>
            <div className="message-body">
              <span className="message-role">Agent</span>
              <FormattedMessage content={streamingContent} />
            </div>
          </div>
        )}

        {sending && !streamingContent && (
          <div className="message message-assistant">
            <div className="message-icon">
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <circle cx="12" cy="12" r="3" />
                <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />
              </svg>
            </div>
            <div className="message-body">
              <span className="message-role">Agent</span>
              <div className="typing-dots">
                <span />
                <span />
                <span />
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {folderId && (
        <form className="chat-input-bar" onSubmit={sendMessage}>
          <input
            ref={chatInputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask a question about the files..."
            className="chat-input"
            disabled={sending}
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="btn-send"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" />
            </svg>
          </button>
        </form>
      )}
    </div>
  );
}
