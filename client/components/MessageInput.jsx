"use client";

import { useState, useEffect, useRef } from "react";
import { useSocket } from "@/context/SocketProvider";

export default function MessageInput({ roomId }) {
  const { sendMessage, emitTyping, connected } = useSocket();
  const [text, setText] = useState("");
  const typingTimeout = useRef(null);

  useEffect(() => {
    return () => {
      if (typingTimeout.current) clearTimeout(typingTimeout.current);
    };
  }, []);

  const handleSend = () => {
    const value = text.trim();
    if (!value || !roomId) return;
    sendMessage(roomId, value);
    setText("");
    emitTyping(roomId, false);
  };

  const handleChange = (e) => {
    const value = e.target.value;
    setText(value);

    emitTyping(roomId, true);
    if (typingTimeout.current) clearTimeout(typingTimeout.current);
    typingTimeout.current = setTimeout(() => {
      emitTyping(roomId, false);
    }, 900);
  };

  const disabled = !connected || !roomId;

  return (
    <div className="message-input">
      <input
        value={text}
        onChange={handleChange}
        placeholder={disabled ? "Select a room to start chatting" : "Write a message…"}
        disabled={disabled}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            handleSend();
          }
        }}
      />
      <button onClick={handleSend} disabled={disabled}>
        Send
      </button>
    </div>
  );
}
