// components/ChatWindow.jsx
"use client";

import { useEffect, useMemo, useRef, useState } from "react";

export default function ChatWindow({
  room,
  messages = [],
  currentUser,
  typingUsers = [],
  onSendMessage,
  onTypingChange,
}) {
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const bottomRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  // auto-scroll on new messages
  useEffect(() => {
    if (!bottomRef.current) return;
    bottomRef.current.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length]);

  // ---- typing handler ----
  function updateTyping(nextDraft) {
    setDraft(nextDraft);

    if (!onTypingChange) return;
    const hasText = nextDraft.trim().length > 0;

    if (hasText) {
      onTypingChange(true);
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
      typingTimeoutRef.current = setTimeout(() => {
        onTypingChange(false);
        typingTimeoutRef.current = null;
      }, 1200);
    } else {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
        typingTimeoutRef.current = null;
      }
      onTypingChange(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const text = draft.trim();
    if (!text || !room || !onSendMessage || sending) return;

    setSending(true);
    try {
      await onSendMessage(text);
      setDraft("");
      if (onTypingChange) onTypingChange(false);
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
        typingTimeoutRef.current = null;
      }
    } finally {
      setSending(false);
    }
  }

  const quickEmojis = ["🙂", "😂", "❤️", "👍", "🙌", "🔥"];

  function handleEmojiClick(emoji) {
    updateTyping(draft ? `${draft} ${emoji}` : emoji);
  }

  // typing indicator (others only)
  const otherTyping = typingUsers.filter((u) => u.id !== currentUser?.id);
  const typingText = useMemo(() => {
    if (!otherTyping.length) return "";
    const names = otherTyping.map((u) => u.name || "Someone");
    const base =
      names.length === 1
        ? names[0]
        : names.length === 2
        ? `${names[0]} & ${names[1]}`
        : `${names[0]}, ${names[1]} +${names.length - 2} more`;
    return `${base} ${names.length === 1 ? "is" : "are"} typing…`;
  }, [otherTyping]);

  function formatDateLabel(dateStr) {
    const d = new Date(dateStr);
    const today = new Date();
    const yesterday = new Date();
    yesterday.setDate(today.getDate() - 1);

    const sameDay = (a, b) =>
      a.getFullYear() === b.getFullYear() &&
      a.getMonth() === b.getMonth() &&
      a.getDate() === b.getDate();

    if (sameDay(d, today)) return "Today";
    if (sameDay(d, yesterday)) return "Yesterday";

    return d.toLocaleDateString(undefined, {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  }

  function formatTime(dateVal) {
    const d = new Date(dateVal);
    return d.toLocaleTimeString(undefined, {
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  const grouped = useMemo(() => {
    const map = new Map();
    for (const m of messages) {
      const key = new Date(m.createdAt || Date.now()).toDateString();
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(m);
    }
    return Array.from(map.entries()).sort(
      (a, b) => new Date(a[0]) - new Date(b[0])
    );
  }, [messages]);

  // ------------ NO ROOM SELECTED ------------
  if (!room) {
    return (
      <section className="chat-window intro" aria-label="No room selected">
        <div className="intro-wrapper">
          <article className="intro-main">
            <h2>Welcome to ChatBox</h2>
            <p className="intro-text">
              Select a room on the left or create your own space for focused
              conversations.
            </p>
            <ul className="intro-list">
              <li>
                <strong>general</strong> – quick, casual chat.
              </li>
              <li>
                <strong>support</strong> – doubts, help, and Q&amp;A.
              </li>
              <li>
                <strong>team</strong> – coordinate with your group.
              </li>
              <li>Create a custom room for any topic or project.</li>
            </ul>
          </article>

          <aside className="intro-side">
            <h3>Tips</h3>
            <ol>
              <li>Use different rooms for different topics.</li>
              <li>Keep project discussions grouped in one room.</li>
              <li>Use short names that everyone can recognize.</li>
            </ol>
            <p className="intro-footnote">
              All messages are stored per room on the server.
            </p>
          </aside>
        </div>
      </section>
    );
  }

  const participants = room.users || [];
  const onlineCount = participants.length;

  // ------------ ROOM OPEN ------------
  return (
    <section className="chat-window" aria-label={`Chat in ${room.name}`}>
      <header className="chat-header">
        <div>
          <h2>{room.name}</h2>
          <p className="chat-subtitle">
            Group conversation · {onlineCount} online
          </p>
        </div>

        <div className="chip-row" aria-label="People in this room">
          {participants.map((u) => (
            <div className="user-chip" key={u.id}>
              <span className="chip-avatar">
                {u.name?.charAt(0)?.toUpperCase() ?? "U"}
              </span>
              <span className="chip-name">{u.name}</span>
            </div>
          ))}
        </div>
      </header>

      <div className="messages">
        {grouped.length === 0 && (
          <div className="messages-empty">
            <div className="empty-room-tip">
              <h3>Start the first message in {room.name}</h3>
              <p>
                This room is ready but nobody has spoken yet. Break the ice or
                invite teammates to join.
              </p>
            </div>
          </div>
        )}

        {grouped.map(([dayKey, list]) => (
          <div key={dayKey}>
            <div
              style={{
                textAlign: "center",
                margin: "8px 0 6px",
                fontSize: 12,
                color: "#9ca3af",
              }}
            >
              {formatDateLabel(dayKey)}
            </div>

            {list.map((m) => {
              const isSelf = m.userId === currentUser?.id;
              return (
                <div
                  key={m.id}
                  className={`message${isSelf ? " self" : ""}`}
                  aria-label={`${m.userName} at ${formatTime(
                    m.createdAt
                  )} says ${m.text}`}
                >
                  <div className="meta">
                    <span style={{ fontWeight: 600 }}>{m.userName}</span>
                    <span className="time">{formatTime(m.createdAt)}</span>
                  </div>
                  <div className="body">{m.text}</div>
                </div>
              );
            })}
          </div>
        ))}

        <div ref={bottomRef} />
      </div>

      {typingText && (
        <div className="typing-indicator" aria-live="polite">
          {typingText}
        </div>
      )}

      <form className="message-input" onSubmit={handleSubmit}>
        <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
          <input
            type="text"
            value={draft}
            onChange={(e) => updateTyping(e.target.value)}
            placeholder="Write a message…"
            aria-label="Write a message"
            disabled={!room || sending || !onSendMessage}
          />

          <div
            style={{
              display: "flex",
              gap: 6,
              marginTop: 4,
              paddingLeft: 4,
            }}
          >
            {quickEmojis.map((emoji) => (
              <button
                key={emoji}
                type="button"
                onClick={() => handleEmojiClick(emoji)}
                style={{
                  border: "none",
                  background: "transparent",
                  padding: "0 2px",
                  cursor: "pointer",
                  fontSize: 16,
                  lineHeight: 1,
                  opacity: 0.85,
                }}
                aria-label={`Insert ${emoji}`}
              >
                {emoji}
              </button>
            ))}
          </div>
        </div>

        <button
          type="submit"
          disabled={!draft.trim() || sending || !onSendMessage}
        >
          {sending ? "Sending…" : "Send"}
        </button>
      </form>
    </section>
  );
}
