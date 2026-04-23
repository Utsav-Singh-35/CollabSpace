require("dotenv").config();
const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const mongoose = require("mongoose");
const cors = require("cors");
const { registerHandlers, saveRoomToDB } = require("./socket/handlers");
const Room = require("./models/Room");

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    methods: ["GET", "POST"],
  },
});

app.use(cors({ origin: process.env.CLIENT_URL || "http://localhost:5173" }));
app.use(express.json());

app.get("/health", (req, res) => res.json({ status: "ok" }));

app.get("/api/rooms", async (req, res) => {
  try {
    const rooms = await Room.find({}, "roomId pageCount updatedAt").sort({ updatedAt: -1 });
    res.json(rooms);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get("/api/rooms/:roomId", async (req, res) => {
  try {
    const room = await Room.findOne({ roomId: req.params.roomId }, "-yjsState");
    if (!room) return res.status(404).json({ error: "Room not found" });
    res.json(room);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

mongoose
  .connect(process.env.MONGO_URI || "mongodb://localhost:27017/collabdocs")
  .then(() => console.log("MongoDB connected"))
  .catch((err) => console.error("MongoDB error:", err.message));

io.on("connection", (socket) => {
  console.log("Client connected:", socket.id);
  registerHandlers(io, socket);
});

setInterval(async () => {
  const sids   = io.sockets.adapter.sids;
  const rooms  = io.sockets.adapter.rooms;
  const saved  = [];
  for (const [roomId] of rooms) {
    // Skip socket-id pseudo-rooms (every socket has its own room with its own id)
    if (sids.has(roomId)) continue;
    await saveRoomToDB(roomId);
    saved.push(roomId);
  }
  if (saved.length) console.log(`[AutoSave] Saved ${saved.length} active room(s)`);
}, parseInt(process.env.AUTOSAVE_INTERVAL) || 20000);

const PORT = process.env.PORT || 4000;
server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
