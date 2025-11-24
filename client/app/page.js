// app/page.js
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { io } from "socket.io-client";
import ChatWindow from "@/components/ChatWindow";

const DEFAULT_ROOMS = ["general", "random", "support", "team", "Collab", "scam", "you"];

export default function ChatPage() {
  const [displayName, setDisplayName] = useState("");
  const [joined, setJoined] = useState(false);

  const [rooms, setRooms] = useState(
    DEFAULT_ROOMS.map((id) => ({ id, name: id, membersCount: 0 }))
  );
  const [activeRoomId, setActiveRoomId] = useState(null);

  const [messagesByRoom, setMessagesByRoom] = useState({});
  const [typingByRoom, setTypingByRoom] = useState({});
  const [usersByRoom, setUsersByRoom] = useState({});

  const [roomFilter, setRoomFilter] = useState("");
  const [newRoomName, setNewRoomName] = useState("");

  const [connected, setConnected] = useState(false);

  const socketRef = useRef(null);

  const user = useMemo(
    () => ({
      id: `user-${(displayName || "Guest").toLowerCase().replace(/\s+/g, "-")}`,
      name: displayName || "Guest",
    }),
    [displayName]
  );

  // ---------------- SOCKET SETUP (once) ----------------
  useEffect(() => {
    const url = process.env.NEXT_PUBLIC_SOCKET_URL || "http://localhost:4000";

    const socket = io(url, {
      transports: ["websocket"],
    });

    socketRef.current = socket;

    socket.on("connect", () => {
      setConnected(true);
    });

    socket.on("disconnect", () => {
      setConnected(false);
    });

    // room list / online counts
    socket.on("rooms:state", (serverRooms) => {
      const map = new Map();
      // ensure default rooms exist
      DEFAULT_ROOMS.forEach((id) =>
        map.set(id, { id, name: id, membersCount: 0 })
      );
      (serverRooms || []).forEach((r) => {
        map.set(r.id, {
          id: r.id,
          name: r.name || r.id,
          membersCount: r.membersCount ?? 0,
        });
      });
      setRooms(Array.from(map.values()));
    });

    // joined room confirmation
    socket.on("room:joined", (roomInfo) => {
      if (!roomInfo || !roomInfo.id) return;
      setActiveRoomId(roomInfo.id);
      setRooms((prev) =>
        prev.map((r) =>
          r.id === roomInfo.id
            ? { ...r, membersCount: roomInfo.membersCount ?? r.membersCount }
            : r
        )
      );
    });

    // participants list for a room
    socket.on("room:participants", ({ roomId, users }) => {
      const list = users || [];
      setUsersByRoom((prev) => ({ ...prev, [roomId]: list }));
      setRooms((prev) =>
        prev.map((r) =>
          r.id === roomId ? { ...r, membersCount: list.length } : r
        )
      );
    });

    // new message
    socket.on("message:new", (msg) => {
      if (!msg || !msg.roomId) return;
      setMessagesByRoom((prev) => ({
        ...prev,
        [msg.roomId]: [...(prev[msg.roomId] || []), msg],
      }));
    });

    // typing indicator
    socket.on("typing:update", ({ roomId, user: typingUser, isTyping }) => {
      if (!roomId || !typingUser) return;
      setTypingByRoom((prev) => {
        const current = prev[roomId] || [];
        const exists = current.find((u) => u.id === typingUser.id);
        let next;
        if (isTyping) {
          next = exists ? current : [...current, typingUser];
        } else {
          next = current.filter((u) => u.id !== typingUser.id);
        }
        return { ...prev, [roomId]: next };
      });
    });

    return () => {
      socket.removeAllListeners();
      socket.disconnect();
      socketRef.current = null;
    };
  }, []);

  // ---------------- SEND NAME TO SERVER ----------------
  useEffect(() => {
    const socket = socketRef.current;
    if (!socket) return;
    if (joined && displayName.trim()) {
      socket.emit("user:setName", displayName.trim());
    }
  }, [joined, displayName]);

  // ---------------- DERIVED STATE ----------------
  const activeRoom = useMemo(
    () => rooms.find((r) => r.id === activeRoomId) || null,
    [rooms, activeRoomId]
  );

  const roomMessages = activeRoom ? messagesByRoom[activeRoom.id] || [] : [];
  const typingUsers = activeRoom ? typingByRoom[activeRoom.id] || [] : [];
  const roomUsers = activeRoom ? usersByRoom[activeRoom.id] || [] : [];

  // ---------------- ROOM ACTIONS ----------------
  function handleSelectRoom(roomId) {
    setActiveRoomId(roomId);
    const socket = socketRef.current;
    if (!socket) return;
    socket.emit("room:join", roomId); // server auto-creates if needed
  }

  function handleCreateRoom() {
    const name = newRoomName.trim();
    if (!name) return;
    handleSelectRoom(name);
    setNewRoomName("");
  }

  const visibleRooms = rooms.filter((r) =>
    r.name.toLowerCase().includes(roomFilter.toLowerCase())
  );

  // ---------------- MESSAGE ACTIONS ----------------
  async function handleSendMessage(text) {
    const socket = socketRef.current;
    if (!socket || !activeRoom) return;
    socket.emit("message:send", { text });
  }

  function handleTypingChange(isTyping) {
    const socket = socketRef.current;
    if (!socket || !activeRoom) return;
    socket.emit("typing", !!isTyping);
  }

  // ---------------- WELCOME SCREEN ----------------
  if (!joined) {
    return (
      <div className="landing-wrapper">
        <div className="auth-panel">
          <h1>Welcome to ChatBox Live</h1>
          <p className="auth-subtitle">
            Choose a display name to join the conversations. You can use your
            first name or a nickname.
          </p>

          <label className="field-label" htmlFor="display-name">
            Display name
          </label>
          <input
            id="display-name"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="e.g. Om Patil"
          />

          <button
            className="primary-btn"
            onClick={() => {
              if (!displayName.trim()) return;
              setJoined(true);
              // auto-select general on first join
              setActiveRoomId("general");
              const socket = socketRef.current;
              if (socket) {
                socket.emit("user:setName", displayName.trim());
                socket.emit("room:join", "general");
              }
            }}
            disabled={!displayName.trim()}
          >
            Join chat
          </button>

          <p className="auth-hint">
            This name will be visible to others in the rooms you join.
          </p>
        </div>
      </div>
    );
  }

  // ---------------- MAIN APP UI ----------------
  return (
    <div className="app-root">
      <header className="navbar">
        <div className="nav-left">
          <div className="logo-badge">C</div>
          <div className="brand-block">
            <div className="brand">CHATBOX</div>
            <div className="brand-sub">Realtime rooms · Built by Om Patil</div>
          </div>
        </div>

        <div className="nav-right">
          <div className="connection-pill">
            <span className={`status-dot ${connected ? "online" : "offline"}`} />
            <span>{connected ? "Connected" : "Disconnected"}</span>
          </div>

          <div className="user-pill">
            <div className="avatar">
              {user.name?.charAt(0)?.toUpperCase() || "U"}
            </div>
            <div className="user-meta">
              <span className="user-name">{user.name}</span>
              <button
                type="button"
                className="link-btn"
                onClick={() => {
                  setJoined(false);
                  setActiveRoomId(null);
                }}
              >
                change name
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="shell">
        {/* Rooms sidebar */}
        <aside className="chatlist" aria-label="Rooms list">
          <div className="rooms-header">
            <h3>Rooms</h3>
            <input
              type="text"
              className="room-search"
              placeholder="Search rooms"
              aria-label="Search rooms"
              value={roomFilter}
              onChange={(e) => setRoomFilter(e.target.value)}
            />
          </div>

          <div className="rooms">
            {visibleRooms.map((r) => (
              <button
                key={r.id}
                type="button"
                className={"room" + (r.id === activeRoomId ? " active" : "")}
                onClick={() => handleSelectRoom(r.id)}
              >
                <span>{r.name}</span>
                <span className="room-meta">
                  <span className="room-dot" />
                  {r.membersCount} online
                </span>
              </button>
            ))}
          </div>

          <div className="new-room">
            <input
              placeholder="Create room…"
              value={newRoomName}
              onChange={(e) => setNewRoomName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleCreateRoom();
                }
              }}
            />
            <button type="button" onClick={handleCreateRoom}>
              Create
            </button>
          </div>
        </aside>

        {/* Chat window */}
        <ChatWindow
          room={activeRoom ? { ...activeRoom, users: roomUsers } : null}
          messages={roomMessages}
          currentUser={user}
          typingUsers={typingUsers}
          onSendMessage={handleSendMessage}
          onTypingChange={handleTypingChange}
        />
      </main>
    </div>
  );
}
