import React, { useEffect, useRef, useState } from "react";
import Quill from "quill";
import * as Y from "yjs";
import { QuillBinding } from "y-quill";
import socket from "../socket/socket";
import { useBreakpoint } from "../hooks/useBreakpoint";
import "quill/dist/quill.snow.css";

const A4_W = 794;
const A4_H = 1123;

export default function Editor({ roomId }) {
  const ydocRef     = useRef(null);
  const quillsRef   = useRef([]);
  const bindingsRef = useRef([]);
  const domRefs     = useRef([]);
  const isRemote    = useRef(false);
  const saveTimer   = useRef(null);
  const scrollRef   = useRef(null);

  const [pageCount,  setPageCount]  = useState(1);
  const [activePage, setActivePage] = useState(0);
  const [saveStatus, setSaveStatus] = useState("saved");
  const [showSidebar, setShowSidebar] = useState(false);

  const { isMobile, isTablet, width } = useBreakpoint();

  // Scale A4 to fit screen on small devices
  const availW = width - (isMobile ? 0 : isTablet ? (showSidebar ? 160 : 0) : 176);
  const scale  = availW < A4_W + 80 ? (availW - (isMobile ? 16 : 40)) / A4_W : 1;
  const scaledH = A4_H * scale;

  useEffect(() => {
    const ydoc = new Y.Doc();
    ydocRef.current = ydoc;
    socket.on("receive-update", ({ update }) => {
      isRemote.current = true;
      Y.applyUpdate(ydoc, new Uint8Array(update));
      isRemote.current = false;
    });
    socket.on("page-count-update", ({ count }) => setPageCount((p) => Math.max(p, count)));
    socket.on("room-saved", () => setSaveStatus("saved"));
    return () => {
      socket.off("receive-update"); socket.off("page-count-update"); socket.off("room-saved");
      bindingsRef.current.forEach((b) => b?.destroy());
      ydoc.destroy();
      ydocRef.current = null; quillsRef.current = []; bindingsRef.current = [];
    };
  }, [roomId]);

  useEffect(() => {
    const ydoc = ydocRef.current;
    if (!ydoc) return;
    for (let i = 0; i < pageCount; i++) {
      if (quillsRef.current[i]) continue;
      const el = domRefs.current[i];
      if (!el) continue;
      const ytext = ydoc.getText(`page-${i}`);
      const q = new Quill(el, {
        theme: "snow",
        placeholder: i === 0 ? "Start writing…" : "Continue on this page…",
        modules: { toolbar: false, history: { delay: 400, maxStack: 200, userOnly: true } },
      });
      quillsRef.current[i]   = q;
      bindingsRef.current[i] = new QuillBinding(ytext, q);

      // Attach update listener to ALL pages (not just page 0)
      if (i === 0) {
        ydoc.on("update", (update) => {
          if (!isRemote.current) {
            socket.emit("send-update", { roomId, update: Array.from(update) });
            setSaveStatus("saving");
            clearTimeout(saveTimer.current);
            saveTimer.current = setTimeout(() => {
              // Collect HTML snapshot from every mounted page
              const pageSnapshots = quillsRef.current
                .filter(Boolean)
                .map((q, idx) => ({
                  index: idx,
                  text:  q.getText(),
                  html:  q.root.innerHTML,
                }));
              socket.emit("save-room", { roomId, pageSnapshots });
            }, 2000);
          }
        });
      }
    }
  }, [pageCount, roomId]);

  const addPage = () => {
    const next = pageCount + 1;
    setPageCount(next);
    socket.emit("add-page", { roomId, count: next });
    // Save page count immediately
    setTimeout(() => {
      socket.emit("save-room", { roomId, pageSnapshots: [] });
      setActivePage(next - 1);
      document.querySelector(`[data-page="${next - 1}"]`)?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 80);
  };

  const fmt = (name, val) => {
    const q = quillsRef.current[activePage];
    if (!q) return;
    q.format(name, q.getFormat()[name] === val ? false : val);
  };
  const applyHeader = (val) => {
    const q = quillsRef.current[activePage];
    if (q) q.format("header", val === "0" ? false : parseInt(val));
  };
  const undo = () => quillsRef.current[activePage]?.history?.undo();
  const redo = () => quillsRef.current[activePage]?.history?.redo();

  const sidebarVisible = !isMobile && (!isTablet || showSidebar);

  return (
    <div style={{ display: "flex", height: "100%", overflow: "hidden", fontFamily: "Inter, sans-serif", position: "relative" }}>

      {/* ══ SIDEBAR ══ */}
      {/* Mobile: slide-over drawer */}
      {isMobile && showSidebar && (
        <div style={{ position: "absolute", inset: 0, zIndex: 40, display: "flex" }}>
          <div style={{ flex: 1, background: "rgba(0,0,0,.3)" }} onClick={() => setShowSidebar(false)} />
          <div style={{ width: "160px", background: "#f0f0f5", borderLeft: "1px solid #e0e0e8", overflowY: "auto", display: "flex", flexDirection: "column", alignItems: "center", padding: "16px 0 80px", gap: "12px" }}>
            <SidebarContent pageCount={pageCount} activePage={activePage} ydocRef={ydocRef} setActivePage={setActivePage} addPage={addPage} />
          </div>
        </div>
      )}

      {/* Desktop/tablet: static sidebar */}
      {sidebarVisible && (
        <div style={{ width: "160px", flexShrink: 0, background: "#f0f0f5", borderRight: "1px solid #e0e0e8", overflowY: "auto", display: "flex", flexDirection: "column", alignItems: "center", padding: "16px 0 80px", gap: "12px" }}>
          <SidebarContent pageCount={pageCount} activePage={activePage} ydocRef={ydocRef} setActivePage={setActivePage} addPage={addPage} />
        </div>
      )}

      {/* ══ MAIN PANEL ══ */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden", background: "#e8e8ed", minWidth: 0 }}>

        {/* Formatting toolbar */}
        <div style={{ height: isMobile ? "44px" : "48px", background: "#fff", borderBottom: "1px solid #e5e5ea", display: "flex", alignItems: "center", padding: "0 8px", gap: "1px", flexShrink: 0, overflowX: "auto" }}>

          {/* Sidebar toggle on mobile/tablet */}
          {(isMobile || isTablet) && (
            <>
              <TBtn title="Pages" onClick={() => setShowSidebar((v) => !v)}>
                <svg width="15" height="15" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="3" width="7" height="9" rx="1" /><rect x="14" y="3" width="7" height="9" rx="1" /><rect x="3" y="16" width="7" height="5" rx="1" /><rect x="14" y="16" width="7" height="5" rx="1" />
                </svg>
              </TBtn>
              <div style={{ width: "1px", height: "20px", background: "#e5e5ea", margin: "0 4px", flexShrink: 0 }} />
            </>
          )}

          <TBtn title="Bold"      onClick={() => fmt("bold", true)}><BoldIcon /></TBtn>
          <TBtn title="Italic"    onClick={() => fmt("italic", true)}><ItalicIcon /></TBtn>
          <TBtn title="Underline" onClick={() => fmt("underline", true)}><UnderlineIcon /></TBtn>
          <div style={{ width: "1px", height: "20px", background: "#e5e5ea", margin: "0 4px", flexShrink: 0 }} />
          <select onChange={(e) => { applyHeader(e.target.value); e.target.value = "0"; }} defaultValue="0"
            style={{ height: "30px", borderRadius: "7px", border: "1px solid #e5e5ea", background: "#f5f5f7", color: "#3a3a3c", fontSize: "12px", padding: "0 6px", cursor: "pointer", outline: "none", fontFamily: "Inter,sans-serif", minWidth: isMobile ? "80px" : "100px", flexShrink: 0 }}>
            <option value="0">Normal</option>
            <option value="1">H1</option>
            <option value="2">H2</option>
            <option value="3">H3</option>
          </select>
          <div style={{ width: "1px", height: "20px", background: "#e5e5ea", margin: "0 4px", flexShrink: 0 }} />
          <TBtn title="Ordered list"  onClick={() => fmt("list", "ordered")}><OListIcon /></TBtn>
          <TBtn title="Bullet list"   onClick={() => fmt("list", "bullet")}><UListIcon /></TBtn>
          <div style={{ width: "1px", height: "20px", background: "#e5e5ea", margin: "0 4px", flexShrink: 0 }} />
          <TBtn title="Undo" onClick={undo}><UndoIcon /></TBtn>
          <TBtn title="Redo" onClick={redo}><RedoIcon /></TBtn>

          <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: "5px", fontSize: "11px", color: "#aeaeb2", fontWeight: 500, flexShrink: 0, paddingRight: "8px" }}>
            <div style={{ width: "6px", height: "6px", borderRadius: "50%", background: saveStatus === "saved" ? "#34c759" : "#ff9500" }} />
            {!isMobile && (saveStatus === "saved" ? "Saved" : "Saving…")}
          </div>
        </div>

        {/* Pages scroll */}
        <div
          ref={scrollRef}
          onScroll={(e) => {
            const pageH = scaledH + 24;
            const idx = Math.round(e.currentTarget.scrollTop / pageH);
            setActivePage(Math.min(idx, pageCount - 1));
          }}
          style={{ flex: 1, overflowY: "auto", overflowX: "hidden", padding: isMobile ? "16px 8px 40px" : "32px 40px 64px", display: "flex", flexDirection: "column", alignItems: "center", gap: "24px" }}
        >
          {Array.from({ length: pageCount }).map((_, i) => (
            <div key={i} data-page={i} style={{
              width: `${A4_W * scale}px`,
              minHeight: `${scaledH}px`,
              background: "#fff",
              borderRadius: "3px",
              boxShadow: "0 1px 4px rgba(0,0,0,.06), 0 6px 24px rgba(0,0,0,.10)",
              position: "relative", flexShrink: 0,
              transformOrigin: "top center",
            }}>
              <div style={{ transform: `scale(${scale})`, transformOrigin: "top left", width: `${A4_W}px` }}>
                <div ref={(el) => { domRefs.current[i] = el; }} className="page-editor-mount" style={{ minHeight: `${A4_H}px` }} />
              </div>
              <div style={{ position: "absolute", bottom: "16px", left: 0, right: 0, textAlign: "center", fontSize: "11px", color: "#d1d1d6", pointerEvents: "none", userSelect: "none" }}>
                {i + 1}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ── Sidebar content (shared between static + drawer) ── */
function SidebarContent({ pageCount, activePage, ydocRef, setActivePage, addPage }) {
  return (
    <>
      <p style={{ fontSize: "10px", fontWeight: 700, color: "#aeaeb2", textTransform: "uppercase", letterSpacing: "0.12em", alignSelf: "flex-start", paddingLeft: "14px" }}>Pages</p>
      {Array.from({ length: pageCount }).map((_, i) => (
        <div key={i} onClick={() => {
          setActivePage(i);
          document.querySelector(`[data-page="${i}"]`)?.scrollIntoView({ behavior: "smooth", block: "start" });
        }} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "5px", cursor: "pointer", width: "100%", padding: "0 12px" }}>
          <div style={{ width: "100%", aspectRatio: "1 / 1.414", background: "#fff", borderRadius: "4px", border: activePage === i ? "2.5px solid #FFD60A" : "1.5px solid #d1d1d6", boxShadow: activePage === i ? "0 0 0 3px rgba(255,214,10,.18)" : "0 2px 6px rgba(0,0,0,.08)", overflow: "hidden", position: "relative", transition: "border-color .15s" }}>
            <PageThumb ydoc={ydocRef.current} idx={i} />
          </div>
          <span style={{ fontSize: "11px", fontWeight: 600, color: activePage === i ? "#CC7722" : "#aeaeb2" }}>{i + 1}</span>
        </div>
      ))}
      <div style={{ width: "100%", padding: "0 12px" }}>
        <button onClick={addPage} style={{ width: "100%", height: "36px", background: "transparent", border: "1.5px dashed #c7c7cc", borderRadius: "4px", color: "#aeaeb2", fontSize: "12px", fontWeight: 600, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: "4px", fontFamily: "Inter,sans-serif" }}
          onMouseEnter={(e) => { e.currentTarget.style.borderColor = "#FFD60A"; e.currentTarget.style.color = "#CC7722"; }}
          onMouseLeave={(e) => { e.currentTarget.style.borderColor = "#c7c7cc"; e.currentTarget.style.color = "#aeaeb2"; }}>
          + Add Page
        </button>
      </div>
    </>
  );
}

function PageThumb({ ydoc, idx }) {
  const [text, setText] = useState("");
  useEffect(() => {
    if (!ydoc) return;
    const ytext = ydoc.getText(`page-${idx}`);
    const update = () => setText(ytext.toString().slice(0, 600));
    update(); ytext.observe(update);
    return () => ytext.unobserve(update);
  }, [ydoc, idx]);
  return (
    <div style={{ position: "absolute", inset: 0, padding: "10% 12%", fontSize: "3.2px", color: "#3a3a3c", lineHeight: 1.75, wordBreak: "break-word", whiteSpace: "pre-wrap", pointerEvents: "none", overflow: "hidden" }}>
      {text || <div style={{ display: "flex", flexDirection: "column", gap: "3px", opacity: 0.2 }}>
        {[80, 65, 72, 55].map((w, i) => <div key={i} style={{ height: "2px", background: "#aeaeb2", borderRadius: "1px", width: `${w}%` }} />)}
      </div>}
    </div>
  );
}

function TBtn({ onClick, title, children }) {
  const [h, setH] = useState(false);
  return (
    <button onClick={onClick} title={title} onMouseEnter={() => setH(true)} onMouseLeave={() => setH(false)}
      style={{ width: "30px", height: "30px", borderRadius: "6px", border: "none", cursor: "pointer", background: h ? "#f2f2f7" : "transparent", color: "#3a3a3c", display: "flex", alignItems: "center", justifyContent: "center", transition: "background .1s", flexShrink: 0 }}>
      {children}
    </button>
  );
}

const BoldIcon      = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M6 4h8a4 4 0 010 8H6z"/><path d="M6 12h9a4 4 0 010 8H6z"/></svg>;
const ItalicIcon    = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="19" y1="4" x2="10" y2="4"/><line x1="14" y1="20" x2="5" y2="20"/><line x1="15" y1="4" x2="9" y2="20"/></svg>;
const UnderlineIcon = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M6 3v7a6 6 0 0012 0V3"/><line x1="4" y1="21" x2="20" y2="21"/></svg>;
const OListIcon     = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="10" y1="6" x2="21" y2="6"/><line x1="10" y1="12" x2="21" y2="12"/><line x1="10" y1="18" x2="21" y2="18"/><path d="M4 6h1v4"/><path d="M4 10h2"/><path d="M6 18H4c0-1 2-2 2-3s-1-1.5-2-1"/></svg>;
const UListIcon     = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="9" y1="6" x2="20" y2="6"/><line x1="9" y1="12" x2="20" y2="12"/><line x1="9" y1="18" x2="20" y2="18"/><circle cx="4" cy="6" r="1" fill="currentColor"/><circle cx="4" cy="12" r="1" fill="currentColor"/><circle cx="4" cy="18" r="1" fill="currentColor"/></svg>;
const UndoIcon      = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 14 4 9 9 4"/><path d="M20 20v-7a4 4 0 00-4-4H4"/></svg>;
const RedoIcon      = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 14 20 9 15 4"/><path d="M4 20v-7a4 4 0 014-4h12"/></svg>;
