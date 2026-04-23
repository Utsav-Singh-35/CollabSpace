const Y = require("yjs");

const ydocs       = new Map();
const roomUsers   = new Map();
const roomStrokes = new Map();
const roomPages   = new Map();

function getYDoc(roomId) {
  if (!ydocs.has(roomId)) ydocs.set(roomId, new Y.Doc());
  return ydocs.get(roomId);
}

function addUser(roomId, user) {
  if (!roomUsers.has(roomId)) roomUsers.set(roomId, new Map());
  roomUsers.get(roomId).set(user.socketId, user);
}

function removeUser(roomId, socketId) {
  if (!roomUsers.has(roomId)) return;
  roomUsers.get(roomId).delete(socketId);
  if (roomUsers.get(roomId).size === 0) roomUsers.delete(roomId);
}

function getUsers(roomId) {
  if (!roomUsers.has(roomId)) return [];
  return Array.from(roomUsers.get(roomId).values());
}

function getStrokes(roomId) {
  if (!roomStrokes.has(roomId)) roomStrokes.set(roomId, []);
  return roomStrokes.get(roomId);
}

function setStrokes(roomId, strokes) {
  roomStrokes.set(roomId, strokes);
}

function addStroke(roomId, stroke) {
  if (!roomStrokes.has(roomId)) roomStrokes.set(roomId, []);
  roomStrokes.get(roomId).push(stroke);
}

function removeLastStroke(roomId) {
  if (!roomStrokes.has(roomId)) return null;
  const arr = roomStrokes.get(roomId);
  return arr.length === 0 ? null : arr.pop();
}

function clearStrokes(roomId) {
  roomStrokes.set(roomId, []);
}

function getPageCount(roomId) {
  return roomPages.get(roomId) || 1;
}

function setPageCount(roomId, count) {
  roomPages.set(roomId, count);
}

module.exports = {
  getYDoc,
  addUser, removeUser, getUsers,
  getStrokes, setStrokes, addStroke, removeLastStroke, clearStrokes,
  getPageCount, setPageCount,
};
