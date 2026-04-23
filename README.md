# CollabSpace

A real-time collaborative workspace — a hybrid of Google Docs and Figma — built with the MERN stack and Socket.IO.

## Features

- Real-time collaborative rich text editor (Quill + Y.js CRDT)
- Collaborative whiteboard with pen, marker, shapes, and line tools
- Live cursor tracking with user names and colors
- User presence panel
- Room isolation via Socket.IO rooms
- MongoDB persistence with auto-save

## Project Structure

```
collabspace/
├── server/          # Node.js + Express + Socket.IO backend
│   ├── index.js
│   ├── models/
│   │   └── Room.js
│   └── socket/
│       ├── handlers.js
│       └── roomState.js
└── client/          # React + Vite frontend
    └── src/
        ├── pages/
        │   ├── Home.jsx
        │   └── Room.jsx
        ├── components/
        │   ├── Editor.jsx
        │   ├── Canvas.jsx
        │   ├── CursorLayer.jsx
        │   ├── Toolbar.jsx
        │   └── UserList.jsx
        ├── store/
        │   └── useStore.js
        └── socket/
            └── socket.js
```

## Setup

### Prerequisites
- Node.js 18+
- MongoDB running locally (or a MongoDB Atlas URI)

### 1. Clone and install

```bash
# Install server dependencies
cd server
npm install

# Install client dependencies
cd ../client
npm install
```

### 2. Environment variables

**server/.env**
```
PORT=4000
MONGO_URI=mongodb://localhost:27017/collabdocs
CLIENT_URL=http://localhost:5173
```

**client/.env**
```
VITE_SERVER_URL=http://localhost:4000
```

### 3. Run

Open two terminals:

```bash
# Terminal 1 — backend
cd server
npm run dev

# Terminal 2 — frontend
cd client
npm run dev
```

Visit `http://localhost:5173`, enter a username and room code like `#a1b2c3`.

Share the same room code with another browser tab or user to collaborate in real time.
