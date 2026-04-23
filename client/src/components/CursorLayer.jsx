import React, { useEffect, useRef } from "react";
import useStore from "../store/useStore";
import socket from "../socket/socket";

export default function CursorLayer() {
  const { cursors } = useStore();
  const throttleRef = useRef(null);

  useEffect(() => {
    const onMove = (e) => {
      if (throttleRef.current) return;
      throttleRef.current = setTimeout(() => { throttleRef.current = null; }, 50);
      const roomId = window.location.pathname.split("/room/")[1];
      if (roomId) socket.emit("cursor-move", { roomId, x: e.clientX, y: e.clientY });
    };
    window.addEventListener("mousemove", onMove);
    return () => window.removeEventListener("mousemove", onMove);
  }, []);

  return (
    <div style={{ position: "absolute", inset: 0, pointerEvents: "none", zIndex: 50 }}>
      {Object.entries(cursors).map(([id, c]) => (
        <div key={id} style={{ position: "absolute", left: c.x, top: c.y, transform: "translate(-2px,-2px)", transition: "left 75ms linear, top 75ms linear" }}>
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
            <path d="M4 2L16 10L10 11L7 18L4 2Z" fill={c.color} stroke="white" strokeWidth="1.5" />
          </svg>
          <div style={{
            position: "absolute", top: "20px", left: "12px",
            background: c.color, color: "#1c1c1e",
            padding: "2px 8px", borderRadius: "6px",
            fontSize: "11px", fontWeight: 700,
            whiteSpace: "nowrap", boxShadow: "0 2px 8px rgba(0,0,0,.15)",
            fontFamily: "Inter, sans-serif",
          }}>
            {c.username}
          </div>
        </div>
      ))}
    </div>
  );
}
