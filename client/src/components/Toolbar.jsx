import React, { useState, useRef, useEffect } from "react";
import useStore from "../store/useStore";
import socket from "../socket/socket";
import { useBreakpoint } from "../hooks/useBreakpoint";

const TOOLS = [
  { id: "select",  label: "Select",    path: "M15 15l-2 5L9 9l11 4-5 2zm0 0l5 5" },
  { id: "pen",     label: "Pen",       path: "M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" },
  { id: "marker",  label: "Marker",    path: "M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" },
  { id: "rect",    label: "Rect",      path: "M4 6a2 2 0 012-2h12a2 2 0 012 2v12a2 2 0 01-2 2H6a2 2 0 01-2-2V6z" },
  { id: "circle",  label: "Circle",    path: "M12 2a10 10 0 100 20A10 10 0 0012 2z" },
  { id: "line",    label: "Line",      path: "M4 20L20 4" },
];

const COLORS = ["#1c1c1e","#636366","#ff3b30","#ff9500","#FFD60A","#34c759","#007aff","#CC7722","#af52de"];
const SIZES  = [{ v: 2, l: "S" }, { v: 4, l: "M" }, { v: 8, l: "L" }, { v: 14, l: "XL" }];

export default function Toolbar() {
  const { activeTool, setActiveTool, penColor, setPenColor, penSize, setPenSize } = useStore();
  const [showPalette, setShowPalette] = useState(false);
  const ref = useRef(null);
  const { isMobile } = useBreakpoint();

  useEffect(() => {
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) setShowPalette(false); };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const handleClear = () => {
    const id = window.location.pathname.split("/room/")[1];
    socket.emit("clear-canvas", { roomId: id });
  };

  const btn = (id, active) => ({
    width: isMobile ? "40px" : "36px",
    height: isMobile ? "40px" : "36px",
    borderRadius: "9px",
    display: "flex", alignItems: "center", justifyContent: "center",
    border: "none", cursor: "pointer", transition: "all .12s",
    background: active ? "#FFD60A" : "transparent",
    color: active ? "#1c1c1e" : "#6e6e73",
    boxShadow: active ? "0 2px 8px rgba(255,214,10,.4)" : "none",
    flexShrink: 0,
  });

  const panelStyle = {
    background: "#ffffff", border: "1px solid #e5e5ea",
    boxShadow: "0 4px 20px rgba(0,0,0,.12)",
    display: "flex", gap: "2px",
  };

  if (isMobile) {
    return (
      <div ref={ref} style={{ position: "absolute", bottom: "16px", left: "50%", transform: "translateX(-50%)", zIndex: 30, display: "flex", flexDirection: "column", alignItems: "center", gap: "8px" }}>
        {/* Palette above toolbar on mobile */}
        {showPalette && (
          <div style={{ ...panelStyle, flexDirection: "row", flexWrap: "wrap", borderRadius: "16px", padding: "10px", width: "220px", gap: "6px" }}>
            <div style={{ width: "100%", display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "2px" }}>
              <span style={{ fontSize: "9px", fontWeight: 700, color: "#aeaeb2", textTransform: "uppercase", letterSpacing: "0.08em" }}>Color</span>
              <button onClick={() => setShowPalette(false)} style={{ background: "none", border: "none", cursor: "pointer", color: "#aeaeb2", fontSize: "16px", lineHeight: 1, padding: 0 }}>×</button>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(9, 1fr)", gap: "4px", width: "100%" }}>
              {COLORS.map((c) => (
                <button key={c} onClick={() => setPenColor(c)} style={{ width: "100%", aspectRatio: "1", borderRadius: "6px", background: c, border: penColor === c ? "2.5px solid #CC7722" : "2px solid transparent", cursor: "pointer", transform: penColor === c ? "scale(1.1)" : "scale(1)" }} />
              ))}
            </div>
            <div style={{ width: "100%", height: "1px", background: "#f2f2f7", margin: "2px 0" }} />
            <div style={{ width: "100%", display: "flex", justifyContent: "space-around", alignItems: "flex-end" }}>
              {SIZES.map((s) => (
                <button key={s.v} onClick={() => setPenSize(s.v)} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "3px", background: "none", border: "none", cursor: "pointer", opacity: penSize === s.v ? 1 : 0.35 }}>
                  <div style={{ width: s.v * 2, height: s.v * 2, borderRadius: "50%", background: "#1c1c1e" }} />
                  <span style={{ fontSize: "9px", color: "#6e6e73", fontFamily: "Inter,sans-serif" }}>{s.l}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Horizontal tool bar */}
        <div style={{ ...panelStyle, flexDirection: "row", borderRadius: "16px", padding: "6px" }}>
          {TOOLS.map((t) => (
            <button key={t.id} title={t.label} style={btn(t.id, activeTool === t.id)} onClick={() => setActiveTool(t.id)}>
              <svg width="17" height="17" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.8}>
                <path strokeLinecap="round" strokeLinejoin="round" d={t.path} />
              </svg>
            </button>
          ))}
          <div style={{ width: "1px", background: "#f2f2f7", margin: "0 4px" }} />
          <button style={{ ...btn("_c", showPalette), background: showPalette ? "#f2f2f7" : "transparent" }} onClick={() => setShowPalette((v) => !v)}>
            <div style={{ width: "18px", height: "18px", borderRadius: "50%", background: penColor, border: "2px solid #e5e5ea" }} />
          </button>
          <div style={{ width: "1px", background: "#f2f2f7", margin: "0 4px" }} />
          <button style={{ ...btn("_x", false), color: "#6e6e73" }} onClick={handleClear}>
            <svg width="17" height="17" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.8}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </button>
        </div>
      </div>
    );
  }

  // Desktop/tablet: vertical left toolbar
  return (
    <div ref={ref} style={{ position: "absolute", left: "16px", top: "50%", transform: "translateY(-50%)", zIndex: 30, display: "flex", flexDirection: "column", gap: "0", fontFamily: "Inter, sans-serif" }}>
      <div style={{ ...panelStyle, flexDirection: "column", borderRadius: showPalette ? "16px 16px 0 0" : "16px", padding: "8px", width: "52px" }}>
        {TOOLS.map((t) => (
          <button key={t.id} title={t.label} style={btn(t.id, activeTool === t.id)} onClick={() => setActiveTool(t.id)}
            onMouseEnter={(e) => { if (activeTool !== t.id) e.currentTarget.style.background = "#f5f5f7"; }}
            onMouseLeave={(e) => { if (activeTool !== t.id) e.currentTarget.style.background = "transparent"; }}>
            <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.8}>
              <path strokeLinecap="round" strokeLinejoin="round" d={t.path} />
            </svg>
          </button>
        ))}
        <div style={{ height: "1px", background: "#f2f2f7", margin: "4px 0" }} />
        <button style={{ ...btn("_c", false), background: showPalette ? "#f2f2f7" : "transparent", outline: showPalette ? "2px solid #FFD60A" : "none", outlineOffset: "1px" }} onClick={() => setShowPalette((v) => !v)}>
          <div style={{ width: "18px", height: "18px", borderRadius: "50%", background: penColor, border: "2px solid #e5e5ea", boxShadow: "0 1px 3px rgba(0,0,0,.2)" }} />
        </button>
        <div style={{ height: "1px", background: "#f2f2f7", margin: "4px 0" }} />
        <button style={{ ...btn("_x", false), background: "transparent", color: "#6e6e73" }} onClick={handleClear}
          onMouseEnter={(e) => { e.currentTarget.style.background = "#fff1f0"; e.currentTarget.style.color = "#ff3b30"; }}
          onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "#6e6e73"; }}>
          <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.8}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
        </button>
      </div>

      {showPalette && (
        <div style={{ ...panelStyle, flexDirection: "column", borderTop: "none", borderRadius: "0 0 16px 16px", padding: "12px", width: "160px", gap: "10px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: "10px", fontWeight: 700, color: "#aeaeb2", textTransform: "uppercase", letterSpacing: "0.08em" }}>Color</span>
            <button onClick={() => setShowPalette(false)} style={{ background: "none", border: "none", cursor: "pointer", color: "#aeaeb2", padding: 0, lineHeight: 1, fontSize: "16px" }}>×</button>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: "6px" }}>
            {COLORS.map((c) => (
              <button key={c} onClick={() => setPenColor(c)} style={{ width: "100%", aspectRatio: "1", borderRadius: "7px", background: c, border: penColor === c ? "2.5px solid #CC7722" : "2px solid transparent", cursor: "pointer", transform: penColor === c ? "scale(1.12)" : "scale(1)", transition: "transform .12s", boxShadow: penColor === c ? "0 0 0 2px rgba(204,119,34,.2)" : "none" }} />
            ))}
          </div>
          <div style={{ height: "1px", background: "#f2f2f7" }} />
          <span style={{ fontSize: "10px", fontWeight: 700, color: "#aeaeb2", textTransform: "uppercase", letterSpacing: "0.08em" }}>Size</span>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", padding: "4px 4px 0" }}>
            {SIZES.map((s) => (
              <button key={s.v} onClick={() => setPenSize(s.v)} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "5px", background: "none", border: "none", cursor: "pointer", opacity: penSize === s.v ? 1 : 0.35, transition: "opacity .12s", padding: "4px" }}>
                <div style={{ width: s.v * 3, height: s.v * 3, borderRadius: "50%", background: penSize === s.v ? penColor : "#636366" }} />
                <span style={{ fontSize: "10px", fontWeight: 600, color: penSize === s.v ? "#1c1c1e" : "#aeaeb2", fontFamily: "Inter,sans-serif" }}>{s.l}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
