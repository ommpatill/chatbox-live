// server/src/index.js
require("dotenv").config();
const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const cors = require("cors");

const PORT = process.env.PORT || 4000;

const app = express();
app.use(cors());

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
  },
});

// -------------------- ROOM STORE --------------------
const rooms = new Map();

const DEFAULT_ROOMS = [
  { id: "general", name: "general" },
  { id: "random", name: "random" },
  { id: "support", name: "support" },
  { id: "team", name: "team" },
  { id: "Collab", name: "Collab" },
  { id: "scam", name: "scam" },
  { id: "you", name: "you" },
];

for (const r of DEFAULT_ROOMS) {
  rooms.set(r.id, { ...r, members: new Set() });
}

function getPublicRooms() {
  return Array.from(rooms.values()).map((r) => ({
    id: r.id,
    name: r.name,
    membersCount: r.members.size,
  }));
}

function broadcastRoomsState() {
  io.emit("rooms:state", getPublicRooms());
}

function leaveCurrentRoom(socket) {
  const currentRoomId = socket.data.currentRoomId;
  if (!currentRoomId) return;

  const room = rooms.get(currentRoomId);
  if (room) {
    room.members.delete(socket.id);
  }

  socket.leave(currentRoomId);
  socket.data.currentRoomId = null;

  // update participants in that room
  if (room) {
    const participants = Array.from(room.members).map((sid) => {
      const s = io.sockets.sockets.get(sid);
      return {
        id: s?.data.userId || sid,
        name: s?.data.name || "Guest",
      };
    });

    io.to(room.id).emit("room:participants", {
      roomId: room.id,
      users: participants,
    });
  }
}

// -------------------- SOCKET.IO --------------------
io.on("connection", (socket) => {
  console.log("socket connected:", socket.id);

  socket.data.userId = socket.id;
  socket.data.name = "Guest";
  socket.data.currentRoomId = null;

  // send initial room list
  socket.emit("rooms:state", getPublicRooms());

  // client sets display name
  socket.on("user:setName", (name) => {
    const clean = (name || "").trim();
    socket.data.name = clean || "Guest";
  });

  // client asks to join a room
  socket.on("room:join", (roomId) => {
    const trimmed = String(roomId || "").trim();
    if (!trimmed) return;

    // create room if needed
    if (!rooms.has(trimmed)) {
      rooms.set(trimmed, {
        id: trimmed,
        name: trimmed,
        members: new Set(),
      });
    }

    // leave old room first (keeps counts correct)
    leaveCurrentRoom(socket);

    // join new room
    socket.join(trimmed);
    socket.data.currentRoomId = trimmed;

    const room = rooms.get(trimmed);
    room.members.add(socket.id);

    // ack to the user
    socket.emit("room:joined", {
      id: room.id,
      name: room.name,
      membersCount: room.members.size,
    });

    // update room list everywhere
    broadcastRoomsState();

    // send participant list for this room
    const participants = Array.from(room.members).map((sid) => {
      const s = io.sockets.sockets.get(sid);
      return {
        id: s?.data.userId || sid,
        name: s?.data.name || "Guest",
      };
    });

    io.to(trimmed).emit("room:participants", {
      roomId: trimmed,
      users: participants,
    });
  });

  // incoming chat message
  socket.on("message:send", (payload) => {
    const roomId = socket.data.currentRoomId;
    const text = typeof payload === "string" ? payload : payload?.text;

    if (!roomId) return;
    if (!text || !String(text).trim()) return;

    const message = {
      id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
      roomId,
      userId: socket.data.userId,
      userName: socket.data.name || "Guest",
      text: String(text).trim(),
      createdAt: new Date().toISOString(),
    };

    io.to(roomId).emit("message:new", message);
  });

  // typing indicator (boolean)
  socket.on("typing", (isTyping) => {
    const roomId = socket.data.currentRoomId;
    if (!roomId) return;

    io.to(roomId).emit("typing:update", {
      roomId,
      user: {
        id: socket.data.userId,
        name: socket.data.name || "Guest",
      },
      isTyping: !!isTyping,
    });
  });

  socket.on("disconnect", () => {
    console.log("socket disconnected:", socket.id);
    leaveCurrentRoom(socket);
    broadcastRoomsState();
  });
});

app.get("/", (req, res) => {
  res.send("Chat server running ✅");
});

// 

server.listen(PORT, () => {
  console.log(`Chat server listening on http://localhost:${PORT}`);
});
