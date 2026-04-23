import React, { useState, useRef, useEffect } from "react";
import useStore from "../store/useStore";

export default function UserList() {
  const { users } = useStore();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const h = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  return (
    <div ref={ref} style={{ position: "relative" }}>
      <button
        onClick={() => setOpen(!open)}
        style={{
          display: "flex", alignItems: "center", gap: "8px",
          background: "#f5f5f7", border: "1px solid #e5e5ea",
          borderRadius: "10px", padding: "5px 10px",
          cursor: "pointer", transition: "background .12s",
          fontFamily: "Inter, sans-serif",
        }}
        onMouseEnter={(e) => e.currentTarget.style.background = "#ebebf0"}
        onMouseLeave={(e) => e.currentTarget.style.background = "#f5f5f7"}
      >
        <div style={{ display: "flex" }}>
          {users.slice(0, 4).map((u, i) => (
            <div key={u.socketId} title={u.username} style={{
              width: "22px", height: "22px", borderRadius: "50%",
              background: u.color, border: "2px solid #ffffff",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: "9px", fontWeight: 700, color: "#1c1c1e",
              marginLeft: i > 0 ? "-6px" : 0, zIndex: 4 - i,
              position: "relative",
            }}>
              {u.username[0]?.toUpperCase()}
            </div>
          ))}
        </div>
        <span style={{ fontSize: "0.75rem", fontWeight: 600, color: "#6e6e73" }}>{users.length} online</span>
        <svg width="12" height="12" fill="none" stroke="#6e6e73" viewBox="0 0 24 24"
          style={{ transform: open ? "rotate(180deg)" : "rotate(0)", transition: "transform .15s" }}>
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {open && (
        <div style={{
          position: "absolute", right: 0, top: "calc(100% + 8px)",
          background: "#ffffff", border: "1px solid #e5e5ea",
          borderRadius: "14px", padding: "12px",
          minWidth: "200px", zIndex: 50,
          boxShadow: "0 8px 32px rgba(0,0,0,.12)",
        }}>
          <p style={{ fontSize: "10px", fontWeight: 700, color: "#aeaeb2", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: "10px", padding: "0 4px" }}>
            Collaborators · {users.length}
          </p>
          {users.map((u) => (
            <div key={u.socketId} style={{
              display: "flex", alignItems: "center", gap: "10px",
              padding: "6px 8px", borderRadius: "8px",
              transition: "background .12s", cursor: "default",
            }}
              onMouseEnter={(e) => e.currentTarget.style.background = "#f5f5f7"}
              onMouseLeave={(e) => e.currentTarget.style.background = "transparent"}
            >
              <div style={{
                width: "28px", height: "28px", borderRadius: "50%",
                background: u.color, display: "flex", alignItems: "center",
                justifyContent: "center", fontSize: "11px", fontWeight: 700, color: "#1c1c1e", flexShrink: 0,
              }}>
                {u.username[0]?.toUpperCase()}
              </div>
              <span style={{ fontSize: "0.875rem", color: "#1c1c1e", fontWeight: 500, flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {u.username}
              </span>
              <div style={{ width: "7px", height: "7px", borderRadius: "50%", background: "#34c759", flexShrink: 0 }} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
