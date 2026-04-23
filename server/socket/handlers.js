const Y = require("yjs");
const {
  getYDoc, addUser, removeUser, getUsers,
  getStrokes, setStrokes, addStroke, removeLastStroke, clearStrokes,
  getPageCount, setPageCount,
} = require("./roomState");
const Room = require("../models/Room");

const COLORS = [
  "#FFD60A", "#FF6B6B", "#4ECDC4", "#45B7D1",
  "#96CEB4", "#FFEAA7", "#DDA0DD", "#98D8C8",
  "#F7DC6F", "#BB8FCE",
];
let colorIndex = 0;
function assignColor() {
  return COLORS[(colorIndex++) % COLORS.length];
}

const loadedRooms = new Set();

async function ensureRoomInDB(roomId) {
  try {
    await Room.findOneAndUpdate(
      { roomId },
      { $setOnInsert: { roomId, pageCount: 1, strokes: [], pageSnapshots: [], updatedAt: new Date() } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
  } catch (err) {
    console.error("ensureRoomInDB error:", err.message);
  }
}

async function loadRoomFromDB(roomId) {
  await ensureRoomInDB(roomId);
  if (loadedRooms.has(roomId)) return;
  loadedRooms.add(roomId);

  try {
    const room = await Room.findOne({ roomId });
    if (!room) return;

    const ydoc = getYDoc(roomId);
    if (room.yjsState && room.yjsState.length > 0) {
      Y.applyUpdate(ydoc, new Uint8Array(room.yjsState));
    }
    if (room.pageCount && room.pageCount > 1) {
      setPageCount(roomId, room.pageCount);
    }
    if (room.strokes && room.strokes.length > 0) {
      setStrokes(roomId, room.strokes.map((s) => (s.toObject ? s.toObject() : s)));
    }
  } catch (err) {
    console.error("loadRoomFromDB error:", err.message);
    loadedRooms.delete(roomId);
  }
}

function buildPageSnapshots(ydoc, pageCount) {
  const snapshots = [];
  for (let i = 0; i < pageCount; i++) {
    const ytext = ydoc.getText(`page-${i}`);
    snapshots.push({
      index: i,
      text:  ytext.toString(),
      html:  "",  // populated by client via save-room event if needed
    });
  }
  return snapshots;
}

async function saveRoomToDB(roomId, pageSnapshots = null) {
  try {
    const ydoc      = getYDoc(roomId);
    const state     = Y.encodeStateAsUpdate(ydoc);
    const strokes   = getStrokes(roomId);
    const pageCount = getPageCount(roomId);
    const snapshots = pageSnapshots || buildPageSnapshots(ydoc, pageCount);

    await Room.findOneAndUpdate(
      { roomId },
      {
        $set: {
          yjsState:      Buffer.from(state),
          strokes:       strokes,
          pageCount:     pageCount,
          pageSnapshots: snapshots,
          updatedAt:     new Date(),
        },
      },
      { upsert: true, new: true }
    );

    console.log(`[DB] Saved room ${roomId} — pages: ${pageCount}, strokes: ${strokes.length}`);
  } catch (err) {
    console.error("saveRoomToDB error:", err.message);
  }
}

function registerHandlers(io, socket) {
  socket.on("join-room", async ({ roomId, username }) => {
    await loadRoomFromDB(roomId);

    socket.join(roomId);
    socket.roomId    = roomId;
    socket.username  = username;
    socket.userColor = assignColor();

    addUser(roomId, { socketId: socket.id, username, color: socket.userColor });

    const ydoc      = getYDoc(roomId);
    const state     = Y.encodeStateAsUpdate(ydoc);
    const strokes   = getStrokes(roomId);
    const pageCount = getPageCount(roomId);

    // Send full persisted state to the joining user
    socket.emit("receive-update",    { update: Array.from(state) });
    socket.emit("draw-sync",         { strokes });
    socket.emit("page-count-update", { count: pageCount });

    io.to(roomId).emit("user-list-update", { users: getUsers(roomId) });
    console.log(`[Room] ${username} joined ${roomId}`);
  });

  // Editor: Y.js CRDT update — broadcast + apply to in-memory doc
  socket.on("send-update", ({ roomId, update }) => {
    const ydoc = getYDoc(roomId);
    Y.applyUpdate(ydoc, new Uint8Array(update));
    socket.to(roomId).emit("receive-update", { update });
  });

  // Editor: page added
  socket.on("add-page", ({ roomId, count }) => {
    setPageCount(roomId, count);
    socket.to(roomId).emit("page-count-update", { count });
  });

  // Cursor tracking
  socket.on("cursor-move", ({ roomId, x, y }) => {
    socket.to(roomId).emit("cursor-update", {
      socketId: socket.id,
      username: socket.username,
      color:    socket.userColor,
      x, y,
    });
  });

  // Whiteboard: new stroke
  socket.on("draw-event", ({ roomId, stroke }) => {
    addStroke(roomId, stroke);
    socket.to(roomId).emit("draw-sync-event", { stroke });
  });

  // Whiteboard: undo last stroke — save immediately so it persists
  socket.on("canvas-undo", async ({ roomId }) => {
    const removed = removeLastStroke(roomId);
    if (removed !== null) {
      io.to(roomId).emit("draw-sync", { strokes: getStrokes(roomId) });
      await saveRoomToDB(roomId);
    }
  });

  // Whiteboard: clear — save immediately
  socket.on("clear-canvas", async ({ roomId }) => {
    clearStrokes(roomId);
    io.to(roomId).emit("canvas-cleared");
    await saveRoomToDB(roomId);
  });

  // Explicit save from client (debounced 2s after edits)
  // Client can optionally send pageSnapshots (html per page)
  socket.on("save-room", async ({ roomId, pageSnapshots }) => {
    await saveRoomToDB(roomId, pageSnapshots || null);
    socket.emit("room-saved");
  });

  socket.on("disconnecting", async () => {
    const roomId = socket.roomId;
    if (!roomId) return;
    removeUser(roomId, socket.id);
    await saveRoomToDB(roomId);
    socket.to(roomId).emit("user-list-update", { users: getUsers(roomId) });
    socket.to(roomId).emit("cursor-remove", { socketId: socket.id });
    console.log(`[Room] ${socket.username} left ${roomId}`);
  });
}

module.exports = { registerHandlers, saveRoomToDB };
