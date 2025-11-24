const { Server } = require("socket.io");
const { addMessage, getHistory, listRooms, ensureRoom } = require("./storage");

function initSocket(httpServer) {
  const io = new Server(httpServer, {
    cors: { origin: "*" },
    pingTimeout: 60000,
  });

  const users = new Map();             // socket.id -> { username }
  const presence = {};                 // roomId -> Set(usernames)
  const typingState = {};              // roomId -> Set(usernames)

  io.on("connection", (socket) => {
    const username =
      socket.handshake.auth?.username || `User-${socket.id.slice(0, 5)}`;

    users.set(socket.id, { username });

    emitPresence();

    socket.on("room:list:request", () => {
      socket.emit("room:list", listRooms());
    });

    socket.on("room:create", ({ roomId }) => {
      if (!roomId) return;
      ensureRoom(roomId);
      io.emit("room:list", listRooms());
    });

    socket.on("room:join", ({ roomId }) => {
      if (!roomId) return;
      socket.join(roomId);
      ensureRoom(roomId);

      if (!presence[roomId]) presence[roomId] = new Set();
      presence[roomId].add(username);

      socket.emit("room:history", getHistory(roomId));
      emitPresence();
    });

    socket.on("room:leave", ({ roomId }) => {
      if (!roomId) return;
      socket.leave(roomId);
      if (presence[roomId]) presence[roomId].delete(username);
      if (typingState[roomId]) typingState[roomId].delete(username);
      emitPresence();
      emitTyping(roomId);
    });

    socket.on("chat:send", ({ roomId, content }) => {
      if (!roomId || !content) return;
      const message = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
        sender: username,
        text: content,
        ts: Date.now(),
      };
      addMessage(roomId, message);
      io.to(roomId).emit("message:new", {
        ...message,
        fromSelf: false,
      });
    });

    socket.on("typing", ({ roomId, typing }) => {
      if (!roomId) return;
      if (!typingState[roomId]) typingState[roomId] = new Set();
      if (typing) {
        typingState[roomId].add(username);
      } else {
        typingState[roomId].delete(username);
      }
      emitTyping(roomId);
    });

    socket.on("disconnect", () => {
      users.delete(socket.id);
      for (const roomId of Object.keys(presence)) {
        presence[roomId].delete(username);
      }
      for (const roomId of Object.keys(typingState)) {
        typingState[roomId].delete(username);
      }
      emitPresence();
    });

    function emitPresence() {
      const map = {};
      for (const roomId of Object.keys(presence)) {
        map[roomId] = Array.from(presence[roomId] || []);
      }
      io.emit("presence:update", map);
    }

    function emitTyping(roomId) {
      const set = typingState[roomId] || new Set();
      io.to(roomId).emit("typing:update", Array.from(set));
    }
  });

  return io;
}

module.exports = { initSocket };
