// Simple in-memory storage. Replace with MongoDB for persistence.
const rooms = new Map(); // roomId => { messages: [], users: Set() }

function ensureRoom(roomId) {
  if (!rooms.has(roomId)) {
    rooms.set(roomId, { messages: [], users: new Set() });
  }
  return rooms.get(roomId);
}

function addMessage(roomId, message) {
  const room = ensureRoom(roomId);
  room.messages.push(message);
  // keep last 200 messages
  if (room.messages.length > 200) room.messages.shift();
}

function getHistory(roomId, count = 50) {
  const room = ensureRoom(roomId);
  return room.messages.slice(-count);
}

function listRooms() {
  return Array.from(rooms.keys());
}

module.exports = { ensureRoom, addMessage, getHistory, listRooms };
