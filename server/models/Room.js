const mongoose = require("mongoose");

const pointSchema = new mongoose.Schema(
  { x: Number, y: Number },
  { _id: false }
);

const strokeSchema = new mongoose.Schema(
  {
    id:     String,
    tool:   String,
    color:  String,
    size:   Number,
    points: [pointSchema],
    x:      Number,
    y:      Number,
    width:  Number,
    height: Number,
    radius: Number,
    x2:     Number,
    y2:     Number,
  },
  { _id: false }
);

const pageSnapshotSchema = new mongoose.Schema(
  {
    index:   { type: Number, required: true },
    text:    { type: String, default: "" },   // plain text snapshot
    html:    { type: String, default: "" },   // rich html snapshot
  },
  { _id: false }
);

const roomSchema = new mongoose.Schema({
  roomId:    { type: String, required: true, unique: true },

  // Y.js binary CRDT state — source of truth for live editing
  yjsState:  { type: Buffer, default: null },

  // Human-readable snapshots per page (updated on every save)
  pageSnapshots: { type: [pageSnapshotSchema], default: [] },

  // Number of pages
  pageCount: { type: Number, default: 1 },

  // Whiteboard strokes — full editable list, redrawn on rejoin
  strokes:   { type: [strokeSchema], default: [] },

  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model("Room", roomSchema);
