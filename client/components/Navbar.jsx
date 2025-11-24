// components/Navbar.jsx
"use client";

import { useSocket } from "@/context/SocketProvider";

export default function Navbar({ username, onChangeName }) {
  const { connected } = useSocket();

  const initials =
    username
      ?.split(" ")
      .map((p) => p[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "?";

  return (
    <header className="navbar" aria-label="ChatBox top navigation">
      <div className="nav-left">
        <div className="logo-badge">
          <span>C</span>
        </div>
        <div className="brand-block">
          <div className="brand">ChatBox</div>
          <div className="brand-sub">Realtime rooms · Built by Om Patil</div>
        </div>
      </div>

      <div className="nav-right">
        <div
          className="connection-pill"
          aria-label={connected ? "Online" : "Offline"}
        >
          <span
            className={connected ? "status-dot online" : "status-dot offline"}
          />
          <span>{connected ? "Connected" : "Reconnecting…"}</span>
        </div>

        <div className="user-pill" aria-label="Current user">
          <div className="avatar">{initials}</div>
          <div className="user-meta">
            <span className="user-name">{username}</span>
            <button
              type="button"
              className="link-btn"
              onClick={onChangeName}
            >
              change name
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
