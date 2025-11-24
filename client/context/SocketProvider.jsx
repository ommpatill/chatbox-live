// context/SocketProvider.jsx
"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useMemo,
} from "react";
import io from "socket.io-client";

const SocketContext = createContext(null);

export function useSocket() {
  return useContext(SocketContext);
}

export default function SocketProvider({ username, children }) {
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);
  const [presence, setPresence] = useState({});

  useEffect(() => {
    const url = process.env.NEXT_PUBLIC_SOCKET_URL || "http://localhost:4000";

    const s = io(url, {
      auth: { username },
      transports: ["websocket", "polling"],
    });

    setSocket(s);

    s.on("connect", () => setConnected(true));
    s.on("disconnect", () => setConnected(false));
    s.on("presence:update", (payload) => setPresence(payload || {}));

    return () => {
      s.disconnect();
      setSocket(null);
      setConnected(false);
      setPresence({});
    };
  }, [username]);

  const api = useMemo(
    () => ({
      socket,
      connected,
      presence,
      username,                     // ✅ expose current user here
      sendMessage(roomId, content) {
        if (!socket) return;
        socket.emit("chat:send", { roomId, content });
      },
      createRoom(roomId) {
        if (!socket) return;
        socket.emit("room:create", { roomId });
      },
      joinRoom(roomId) {
        if (!socket) return;
        socket.emit("room:join", { roomId });
      },
      leaveRoom(roomId) {
        if (!socket) return;
        socket.emit("room:leave", { roomId });
      },
      emitTyping(roomId, typing) {
        if (!socket) return;
        socket.emit("typing", { roomId, typing });
      },
      requestRoomList() {
        if (!socket) return;
        socket.emit("room:list:request");
      },
    }),
    [socket, connected, presence, username]
  );

  return (
    <SocketContext.Provider value={api}>{children}</SocketContext.Provider>
  );
}
