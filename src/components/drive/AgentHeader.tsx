import type { User } from "../../types";

interface AgentHeaderProps {
  user: User | null;
  onSignOut: () => void;
}

function FolderIcon() {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      aria-hidden
    >
      <path d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
    </svg>
  );
}

export function AgentHeader({ user, onSignOut }: AgentHeaderProps) {
  return (
    <header className="agent-header">
      <div className="header-brand">
        <FolderIcon />
        <span>Drive Agent</span>
      </div>
      <div className="header-user">
        {user?.picture ? (
          <img
            src={user.picture}
            alt=""
            className="avatar"
            referrerPolicy="no-referrer"
          />
        ) : null}
        <span className="user-name">{user?.name ?? "You"}</span>
        <button type="button" onClick={onSignOut} className="btn-ghost">
          Sign out
        </button>
      </div>
    </header>
  );
}
