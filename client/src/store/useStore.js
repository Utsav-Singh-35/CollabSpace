import { create } from "zustand";

const STORAGE_KEY = "collabspace_user";

function loadUser() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : { username: "", roomId: "" };
  } catch {
    return { username: "", roomId: "" };
  }
}

const saved = loadUser();

const useStore = create((set) => ({
  username:   saved.username || "",
  roomId:     saved.roomId   || "",
  users:      [],
  activeTool: "pen",
  penColor:   "#1c1c1e",
  penSize:    3,
  cursors:    {},

  setUsername: (username) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ username, roomId: useStore.getState().roomId }));
    set({ username });
  },

  setRoomId: (roomId) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ username: useStore.getState().username, roomId }));
    set({ roomId });
  },

  setUsers:      (users)      => set({ users }),
  setActiveTool: (activeTool) => set({ activeTool }),
  setPenColor:   (penColor)   => set({ penColor }),
  setPenSize:    (penSize)    => set({ penSize }),

  updateCursor: (socketId, data) =>
    set((state) => ({ cursors: { ...state.cursors, [socketId]: data } })),

  removeCursor: (socketId) =>
    set((state) => {
      const cursors = { ...state.cursors };
      delete cursors[socketId];
      return { cursors };
    }),
}));

export default useStore;
