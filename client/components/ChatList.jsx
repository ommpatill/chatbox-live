"use client";

import { useEffect, useState } from "react";
import { useSocket } from "@/context/SocketProvider";

const DEFAULT_ROOMS = ["general", "random", "support", "team"];

export default function ChatList({ onSelectRoom, selectedRoom }) {
  const { socket, presence, createRoom, requestRoomList } = useSocket();
  const [rooms, setRooms] = useState(DEFAULT_ROOMS);
  const [newRoom, setNewRoom] = useState("");
  const [filter, setFilter] = useState("");

  useEffect(() => {
    if (!socket) return;

    const handleList = (list) => {
      if (!list || !Array.isArray(list)) return;
      // merge defaults with server rooms (unique)
      const merged = Array.from(new Set([...DEFAULT_ROOMS, ...list]));
      setRooms(merged);
    };

    socket.on("room:list", handleList);
    requestRoomList();

    return () => {
      socket.off("room:list", handleList);
    };
  }, [socket, requestRoomList]);

  const handleCreate = () => {
    const id = newRoom.trim();
    if (!id) return;
    createRoom(id);
    setNewRoom("");
    onSelectRoom(id);
  };

  const visibleRooms = rooms.filter((r) =>
    r.toLowerCase().includes(filter.toLowerCase())
  );

  return (
    <aside className="chatlist" aria-label="Chat rooms">
      <div className="rooms-header">
        <h3>Rooms</h3>
        <input
          className="room-search"
          placeholder="Search rooms"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        />
      </div>

      <div className="rooms" role="list">
        {visibleRooms.map((roomId) => {
          const members = presence?.[roomId] || [];
          return (
            <button
              key={roomId}
              role="listitem"
              onClick={() => onSelectRoom(roomId)}
              className={roomId === selectedRoom ? "room active" : "room"}
            >
              <span>{roomId}</span>
              <span className="room-meta">
                <span className="room-dot" />
                {members.length} online
              </span>
            </button>
          );
        })}
        {!visibleRooms.length && (
          <p className="empty-text">No rooms match that search.</p>
        )}
      </div>

      <div className="new-room" aria-label="Create room">
        <input
          value={newRoom}
          placeholder="Create room…"
          onChange={(e) => setNewRoom(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              handleCreate();
            }
          }}
        />
        <button onClick={handleCreate}>Create</button>
      </div>
    </aside>
  );
}
