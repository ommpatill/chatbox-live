// components/TypingIndicator.jsx
"use client";

import { useSocket } from "@/context/SocketProvider";

export default function TypingIndicator({ users = [] }) {
  const { username } = useSocket() || {};

  // ✅ hide current user from the list
  const others = users.filter((u) => u !== username);

  if (!others.length) return null;

  let text;
  if (others.length === 1) {
    text = `${others[0]} is typing…`;
  } else if (others.length === 2) {
    text = `${others[0]} and ${others[1]} are typing…`;
  } else {
    text = `${others[0]}, ${others[1]} and others are typing…`;
  }

  return <div className="typing-indicator">{text}</div>;
}
