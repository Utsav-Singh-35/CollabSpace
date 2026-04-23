import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import useStore from "../store/useStore";
import socket from "../socket/socket";
import Toolbar from "../components/Toolbar";
import Editor from "../components/Editor";
import Canvas from "../components/Canvas";
import CursorLayer from "../components/CursorLayer";
import UserList from "../components/UserList";
import { useBreakpoint } from "../hooks/useBreakpoint";

const PencilIcon = () => (
  <svg width="15" height="15" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" />
    <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" />
  </svg>
);
const BoardIcon = () => (
  <svg width="15" height="15" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="3" width="18" height="18" rx="2" /><path d="M3 9h18M9 21V9" />
  </svg>
);
const LeaveIcon = () => (
  <svg width="15" height="15" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" />
  </svg>
);

export default function Room() {
  const { roomId }  = useParams();
  const navigate    = useNavigate();
  const { username, setRoomId, setUsers, updateCursor, removeCursor } = useStore();
  const { isMobile, isTablet } = useBreakpoint();

  const [activeTab,  setActiveTab]  = useState(() => {
    return localStorage.getItem("collabspace_tab") || "editor";
  });
  const [connected,  setConnected]  = useState(false);
  const [guestName,  setGuestName]  = useState("");
  const [showPrompt, setShowPrompt] = useState(false);
  const [showLeave,  setShowLeave]  = useState(false);

  const switchTab = (tab) => {
    setActiveTab(tab);
    localStorage.setItem("collabspace_tab", tab);
  };

  useEffect(() => {
    const stored = username || localStorage.getItem("collabspace_user");
    let name = username;
    if (!name && stored) { try { name = JSON.parse(stored).username; } catch {} }
    if (!name) { setShowPrompt(true); return; }
    boot(name);
  }, [roomId]);

  function boot(name) {
    setShowPrompt(false);
    setRoomId(roomId);
    const stored = localStorage.getItem("collabspace_user");
    let prev = {};
    try { prev = stored ? JSON.parse(stored) : {}; } catch {}
    localStorage.setItem("collabspace_user", JSON.stringify({ ...prev, username: name, roomId }));
    if (!socket.connected) socket.connect();
    socket.off("connect"); socket.off("disconnect");
    socket.off("user-list-update"); socket.off("cursor-update"); socket.off("cursor-remove");
    socket.on("connect", () => { setConnected(true); socket.emit("join-room", { roomId, username: name }); });
    socket.on("disconnect", () => setConnected(false));
    socket.on("user-list-update", ({ users }) => setUsers(users));
    socket.on("cursor-update", ({ socketId, username: uname, color, x, y }) => updateCursor(socketId, { username: uname, color, x, y }));
    socket.on("cursor-remove", ({ socketId }) => removeCursor(socketId));
    if (socket.connected) { setConnected(true); socket.emit("join-room", { roomId, username: name }); }
  }

  function handleLeave() { socket.disconnect(); navigate("/"); }

  useEffect(() => () => {
    socket.off("connect"); socket.off("disconnect");
    socket.off("user-list-update"); socket.off("cursor-update"); socket.off("cursor-remove");
    socket.disconnect();
  }, []);

  const headerH = isMobile ? 48 : 56;

  return (
    <div style={{ height: "100vh", width: "100vw", display: "flex", flexDirection: "column", overflow: "hidden", background: "#f0f0f5", fontFamily: "Inter, sans-serif" }}>

      {/* ── Guest prompt ── */}
      {showPrompt && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.45)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 999, padding: "1rem" }}>
          <div style={{ background: "#fff", borderRadius: "20px", padding: "1.75rem", width: "100%", maxWidth: "360px", boxShadow: "0 20px 60px rgba(0,0,0,.2)" }}>
            <div style={{ width: "44px", height: "44px", borderRadius: "12px", background: "#FFD60A", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: "1rem" }}>
              <svg width="22" height="22" fill="none" stroke="#1c1c1e" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
            </div>
            <h2 style={{ fontSize: "1.1rem", fontWeight: 700, color: "#1c1c1e", marginBottom: "4px" }}>Enter your name</h2>
            <p style={{ fontSize: "0.8125rem", color: "#6e6e73", marginBottom: "1.25rem" }}>
              Joining <span style={{ fontFamily: "monospace", color: "#CC7722", fontWeight: 700 }}>#{roomId}</span>
            </p>
            <input autoFocus value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && guestName.trim()) boot(guestName.trim()); }}
              placeholder="Your name"
              style={{ width: "100%", padding: "0.75rem 1rem", border: "1.5px solid #e5e5ea", borderRadius: "12px", fontSize: "1rem", color: "#1c1c1e", background: "#f5f5f7", outline: "none", fontFamily: "Inter,sans-serif", marginBottom: "0.875rem" }}
            />
            <button onClick={() => { if (guestName.trim()) boot(guestName.trim()); }}
              style={{ width: "100%", background: "#FFD60A", border: "none", borderRadius: "12px", padding: "0.875rem", fontWeight: 700, fontSize: "1rem", cursor: "pointer", fontFamily: "Inter,sans-serif" }}>
              Join Room →
            </button>
          </div>
        </div>
      )}

      {/* ── Leave confirmation ── */}
      {showLeave && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.35)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 999, padding: "1rem" }}>
          <div style={{ background: "#fff", borderRadius: "20px", padding: "1.75rem", width: "100%", maxWidth: "340px", boxShadow: "0 20px 60px rgba(0,0,0,.2)" }}>
            <div style={{ width: "44px", height: "44px", borderRadius: "12px", background: "#fff1f0", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: "1rem" }}>
              <svg width="22" height="22" fill="none" stroke="#ff3b30" viewBox="0 0 24 24" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" />
              </svg>
            </div>
            <h2 style={{ fontSize: "1.1rem", fontWeight: 700, color: "#1c1c1e", marginBottom: "6px" }}>Leave room?</h2>
            <p style={{ fontSize: "0.8125rem", color: "#6e6e73", marginBottom: "1.5rem", lineHeight: 1.5 }}>
              Your work is saved. Rejoin anytime with <span style={{ fontFamily: "monospace", color: "#CC7722", fontWeight: 700 }}>#{roomId}</span>.
            </p>
            <div style={{ display: "flex", gap: "10px" }}>
              <button onClick={() => setShowLeave(false)} style={{ flex: 1, background: "#f5f5f7", border: "1px solid #e5e5ea", borderRadius: "12px", padding: "0.75rem", fontWeight: 600, fontSize: "0.875rem", cursor: "pointer", color: "#1c1c1e", fontFamily: "Inter,sans-serif" }}>Stay</button>
              <button onClick={handleLeave} style={{ flex: 1, background: "#ff3b30", border: "none", borderRadius: "12px", padding: "0.75rem", fontWeight: 700, fontSize: "0.875rem", cursor: "pointer", color: "#fff", fontFamily: "Inter,sans-serif" }}>Leave</button>
            </div>
          </div>
        </div>
      )}

      {/* ── Header ── */}
      <header style={{ height: `${headerH}px`, background: "#ffffff", borderBottom: "1px solid #e5e5ea", display: "flex", alignItems: "center", justifyContent: "space-between", padding: isMobile ? "0 12px" : "0 20px", flexShrink: 0, zIndex: 20 }}>

        {/* Left */}
        <div style={{ display: "flex", alignItems: "center", gap: isMobile ? "8px" : "10px" }}>
          <div style={{ width: "30px", height: "30px", borderRadius: "8px", background: "#FFD60A", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
            <svg width="16" height="16" fill="none" stroke="#1c1c1e" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
          </div>
          {!isMobile && <span style={{ fontWeight: 700, fontSize: "0.9375rem", color: "#1c1c1e" }}>CollabSpace</span>}
          {!isMobile && <div style={{ width: "1px", height: "16px", background: "#e5e5ea" }} />}
          <span style={{ fontFamily: "monospace", fontSize: "0.75rem", fontWeight: 700, color: "#CC7722", background: "rgba(204,119,34,.08)", padding: "2px 8px", borderRadius: "6px", border: "1px solid rgba(204,119,34,.15)" }}>#{roomId}</span>
        </div>

        {/* Center: tabs — on mobile show icon-only */}
        <div style={{ display: "flex", gap: "2px", background: "#f2f2f7", border: "1px solid #e5e5ea", borderRadius: "12px", padding: "3px" }}>
          {[["editor", PencilIcon, "Editor"], ["canvas", BoardIcon, "Whiteboard"]].map(([id, Icon, label]) => (
            <button key={id} onClick={() => switchTab(id)} style={{
              display: "flex", alignItems: "center", gap: isMobile ? "0" : "6px",
              padding: isMobile ? "6px 10px" : "6px 16px",
              borderRadius: "9px", fontSize: "0.8125rem", fontWeight: 600,
              border: "none", cursor: "pointer", transition: "all .15s",
              background: activeTab === id ? "#FFD60A" : "transparent",
              color: activeTab === id ? "#1c1c1e" : "#6e6e73",
              boxShadow: activeTab === id ? "0 2px 8px rgba(255,214,10,.3)" : "none",
              fontFamily: "Inter,sans-serif",
            }}>
              <Icon />
              {!isMobile && label}
            </button>
          ))}
        </div>

        {/* Right */}
        <div style={{ display: "flex", alignItems: "center", gap: isMobile ? "6px" : "10px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "5px", fontSize: "0.75rem", color: "#6e6e73", fontWeight: 500 }}>
            <div style={{ width: "7px", height: "7px", borderRadius: "50%", background: connected ? "#34c759" : "#ff3b30" }} />
            {!isMobile && (connected ? "Live" : "Offline")}
          </div>
          {!isMobile && <UserList />}
          <button onClick={() => setShowLeave(true)} title="Leave room" style={{
            display: "flex", alignItems: "center", gap: isMobile ? "0" : "5px",
            padding: isMobile ? "6px 8px" : "6px 12px",
            borderRadius: "9px", border: "1px solid #e5e5ea",
            background: "#f5f5f7", color: "#6e6e73",
            fontSize: "0.8125rem", fontWeight: 600, cursor: "pointer",
            fontFamily: "Inter,sans-serif",
          }}>
            <LeaveIcon />
            {!isMobile && "Leave"}
          </button>
        </div>
      </header>

      {/* ── Content ── */}
      <div style={{ flex: 1, position: "relative", overflow: "hidden" }}>
        <div style={{ position: "absolute", inset: 0, opacity: activeTab === "editor" ? 1 : 0, zIndex: activeTab === "editor" ? 10 : 0, pointerEvents: activeTab === "editor" ? "auto" : "none" }}>
          <Editor roomId={roomId} />
        </div>
        <div style={{ position: "absolute", inset: 0, opacity: activeTab === "canvas" ? 1 : 0, zIndex: activeTab === "canvas" ? 10 : 0, pointerEvents: activeTab === "canvas" ? "auto" : "none" }}>
          <Canvas roomId={roomId} />
          <Toolbar />
        </div>
        {!isMobile && <CursorLayer />}
      </div>
    </div>
  );
}
