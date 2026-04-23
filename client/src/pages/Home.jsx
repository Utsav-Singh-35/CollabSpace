import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import useStore from "../store/useStore";

export default function Home() {
  const navigate = useNavigate();
  const { setUsername, setRoomId } = useStore();

  const [name,   setName]   = useState("");
  const [code,   setCode]   = useState("");
  const [mode,   setMode]   = useState(null); // null | "create" | "join"
  const [errors, setErrors] = useState({});
  const [nameHover, setNameHover] = useState(false);

  const genCode = () =>
    Math.floor(Math.random() * 0xffffff).toString(16).padStart(6, "0");

  const selectMode = (m) => {
    setErrors({});
    setCode(m === "create" ? genCode() : "");
    setMode(m);
  };

  const validate = () => {
    const errs = {};
    if (!name.trim()) errs.name = "Username is required";
    if (mode === "join") {
      if (!code.trim()) errs.code = "Room code is required";
      else if (!/^#?[a-f0-9]{6}$/i.test(code.trim()))
        errs.code = "Must be 6 hex characters e.g. a1b2c3";
    }
    return errs;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }
    const clean = (mode === "create" ? code : code.trim().replace(/^#/, "")).toLowerCase();
    setUsername(name.trim());
    setRoomId(clean);
    navigate(`/room/${clean}`);
  };

  const inputStyle = (hasErr) => ({
    width: "100%",
    padding: "0.8rem 1rem",
    border: `1.5px solid ${hasErr ? "#ff3b30" : "#e5e5ea"}`,
    borderRadius: "12px",
    fontSize: "0.9375rem",
    color: "#1c1c1e",
    background: "#f5f5f7",
    outline: "none",
    fontFamily: "Inter, sans-serif",
    transition: "border-color .15s",
  });

  return (
    <div style={{
      minHeight: "100vh", background: "#f5f5f7",
      display: "flex", alignItems: "center", justifyContent: "center",
      padding: "1.5rem", fontFamily: "Inter, sans-serif",
      position: "relative", overflow: "hidden",
    }}>
      {/* Background blobs */}
      <div style={{ position: "absolute", top: "-120px", left: "-120px", width: "500px", height: "500px", background: "#FFD60A", borderRadius: "50%", opacity: 0.1, filter: "blur(80px)", pointerEvents: "none" }} />
      <div style={{ position: "absolute", bottom: "-100px", right: "-100px", width: "400px", height: "400px", background: "#CC7722", borderRadius: "50%", opacity: 0.07, filter: "blur(80px)", pointerEvents: "none" }} />

      <div style={{ position: "relative", zIndex: 1, width: "100%", maxWidth: "400px" }}>

        {/* Logo + title */}
        <div style={{ textAlign: "center", marginBottom: "2rem" }}>
          <div style={{
            display: "inline-flex", alignItems: "center", justifyContent: "center",
            width: "68px", height: "68px", borderRadius: "20px",
            background: "#FFD60A", boxShadow: "0 8px 24px rgba(255,214,10,.35)",
            marginBottom: "1.25rem",
          }}>
            <svg width="34" height="34" fill="none" stroke="#1c1c1e" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2}
                d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          </div>
          <h1 style={{ fontSize: "2rem", fontWeight: 800, color: "#1c1c1e", letterSpacing: "-0.5px", marginBottom: "0.375rem" }}>CollabSpace</h1>
          <p style={{ fontSize: "0.9rem", color: "#6e6e73" }}>Real-time collaborative workspace</p>
        </div>

        {/* ── Mode not selected yet ── */}
        {!mode && (
          <div style={{ background: "#fff", borderRadius: "20px", border: "1px solid #e5e5ea", boxShadow: "0 4px 32px rgba(0,0,0,.07)", overflow: "hidden" }}>
            {/* Username field always visible */}
            <div style={{ padding: "1.75rem 1.75rem 1.25rem" }}>
              <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 700, color: "#1c1c1e", marginBottom: "0.5rem" }}>Username</label>
              <input
                value={name}
                onChange={(e) => { setName(e.target.value); setErrors((err) => ({ ...err, name: undefined })); }}
                placeholder="Enter your name"
                style={inputStyle(errors.name)}
                onFocus={(e) => { e.target.style.borderColor = "#FFD60A"; e.target.style.boxShadow = "0 0 0 3px rgba(255,214,10,.2)"; }}
                onBlur={(e) => { e.target.style.borderColor = errors.name ? "#ff3b30" : "#e5e5ea"; e.target.style.boxShadow = "none"; }}
              />
              {errors.name && <p style={{ fontSize: "0.75rem", color: "#ff3b30", marginTop: "0.375rem" }}>⚠ {errors.name}</p>}
            </div>

            <div style={{ height: "1px", background: "#f2f2f7" }} />

            {/* Two option cards */}
            <div style={{ padding: "1.25rem 1.75rem 1.75rem", display: "flex", flexDirection: "column", gap: "10px" }}>
              <p style={{ fontSize: "0.8125rem", fontWeight: 700, color: "#1c1c1e", marginBottom: "0.25rem" }}>What would you like to do?</p>

              <button
                onClick={() => { if (!name.trim()) { setErrors({ name: "Username is required" }); return; } selectMode("create"); }}
                style={{
                  display: "flex", alignItems: "center", gap: "14px",
                  padding: "1rem 1.25rem", borderRadius: "14px",
                  border: "1.5px solid #e5e5ea", background: "#f9f9fb",
                  cursor: "pointer", textAlign: "left", transition: "all .15s",
                  width: "100%",
                }}
                onMouseEnter={(e) => { e.currentTarget.style.borderColor = "#FFD60A"; e.currentTarget.style.background = "rgba(255,214,10,.05)"; }}
                onMouseLeave={(e) => { e.currentTarget.style.borderColor = "#e5e5ea"; e.currentTarget.style.background = "#f9f9fb"; }}
              >
                <div style={{ width: "40px", height: "40px", borderRadius: "10px", background: "#FFD60A", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                  <svg width="20" height="20" fill="none" stroke="#1c1c1e" viewBox="0 0 24 24" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 5v14M5 12h14" />
                  </svg>
                </div>
                <div>
                  <div style={{ fontSize: "0.9rem", fontWeight: 700, color: "#1c1c1e" }}>Create a Room</div>
                  <div style={{ fontSize: "0.75rem", color: "#6e6e73", marginTop: "2px" }}>Start a new collaborative session</div>
                </div>
                <svg style={{ marginLeft: "auto", flexShrink: 0 }} width="16" height="16" fill="none" stroke="#aeaeb2" viewBox="0 0 24 24" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="M9 18l6-6-6-6" /></svg>
              </button>

              <button
                onClick={() => { if (!name.trim()) { setErrors({ name: "Username is required" }); return; } selectMode("join"); }}
                style={{
                  display: "flex", alignItems: "center", gap: "14px",
                  padding: "1rem 1.25rem", borderRadius: "14px",
                  border: "1.5px solid #e5e5ea", background: "#f9f9fb",
                  cursor: "pointer", textAlign: "left", transition: "all .15s",
                  width: "100%",
                }}
                onMouseEnter={(e) => { e.currentTarget.style.borderColor = "#CC7722"; e.currentTarget.style.background = "rgba(204,119,34,.04)"; }}
                onMouseLeave={(e) => { e.currentTarget.style.borderColor = "#e5e5ea"; e.currentTarget.style.background = "#f9f9fb"; }}
              >
                <div style={{ width: "40px", height: "40px", borderRadius: "10px", background: "rgba(204,119,34,.12)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                  <svg width="20" height="20" fill="none" stroke="#CC7722" viewBox="0 0 24 24" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                    <path d="M15 3h4a2 2 0 012 2v14a2 2 0 01-2 2h-4" /><polyline points="10 17 15 12 10 7" /><line x1="15" y1="12" x2="3" y2="12" />
                  </svg>
                </div>
                <div>
                  <div style={{ fontSize: "0.9rem", fontWeight: 700, color: "#1c1c1e" }}>Join a Room</div>
                  <div style={{ fontSize: "0.75rem", color: "#6e6e73", marginTop: "2px" }}>Enter a code to join someone's session</div>
                </div>
                <svg style={{ marginLeft: "auto", flexShrink: 0 }} width="16" height="16" fill="none" stroke="#aeaeb2" viewBox="0 0 24 24" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="M9 18l6-6-6-6" /></svg>
              </button>
            </div>
          </div>
        )}

        {/* ── Create Room ── */}
        {mode === "create" && (
          <div style={{ background: "#fff", borderRadius: "20px", border: "1px solid #e5e5ea", boxShadow: "0 4px 32px rgba(0,0,0,.07)", padding: "1.75rem" }}>
            <button onClick={() => setMode(null)} style={{ display: "flex", alignItems: "center", gap: "6px", background: "none", border: "none", cursor: "pointer", color: "#6e6e73", fontSize: "0.8125rem", fontWeight: 600, marginBottom: "1.25rem", padding: 0, fontFamily: "Inter,sans-serif" }}>
              <svg width="14" height="14" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5M12 19l-7-7 7-7" /></svg>
              Back
            </button>

            <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "1.5rem" }}>
              <div style={{ width: "36px", height: "36px", borderRadius: "9px", background: "#FFD60A", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <svg width="18" height="18" fill="none" stroke="#1c1c1e" viewBox="0 0 24 24" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round"><path d="M12 5v14M5 12h14" /></svg>
              </div>
              <div>
                <div style={{ fontSize: "1rem", fontWeight: 700, color: "#1c1c1e" }}>Create a Room</div>
                <div style={{ fontSize: "0.75rem", color: "#6e6e73" }}>Share the code below to invite others</div>
              </div>
            </div>

            <form onSubmit={handleSubmit}>
              {/* Room code display */}
              <div style={{ marginBottom: "1.25rem" }}>
                <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 700, color: "#1c1c1e", marginBottom: "0.5rem" }}>Your Room Code</label>
                <div style={{ display: "flex", gap: "8px" }}>
                  <div style={{
                    flex: 1, padding: "0.8rem 1rem",
                    background: "rgba(255,214,10,.08)", border: "1.5px solid rgba(255,214,10,.4)",
                    borderRadius: "12px", fontFamily: "monospace",
                    fontSize: "1.1rem", fontWeight: 700, color: "#CC7722",
                    letterSpacing: "0.1em", display: "flex", alignItems: "center",
                  }}>
                    #{code}
                  </div>
                  <button type="button" onClick={() => setCode(genCode())}
                    style={{ width: "46px", height: "46px", borderRadius: "12px", border: "1.5px solid #e5e5ea", background: "#f5f5f7", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: "#6e6e73", flexShrink: 0 }}
                    title="Generate new code"
                    onMouseEnter={(e) => { e.currentTarget.style.borderColor = "#FFD60A"; e.currentTarget.style.color = "#CC7722"; }}
                    onMouseLeave={(e) => { e.currentTarget.style.borderColor = "#e5e5ea"; e.currentTarget.style.color = "#6e6e73"; }}
                  >
                    <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
                  </button>
                </div>
                <p style={{ fontSize: "0.75rem", color: "#6e6e73", marginTop: "0.5rem" }}>Share this code with collaborators</p>
              </div>

              <button type="submit" style={{ width: "100%", background: "#FFD60A", border: "none", borderRadius: "12px", padding: "0.875rem", fontWeight: 700, fontSize: "0.9375rem", cursor: "pointer", fontFamily: "Inter,sans-serif", boxShadow: "0 4px 16px rgba(255,214,10,.4)" }}>
                Create &amp; Enter Room →
              </button>
            </form>
          </div>
        )}

        {/* ── Join Room ── */}
        {mode === "join" && (
          <div style={{ background: "#fff", borderRadius: "20px", border: "1px solid #e5e5ea", boxShadow: "0 4px 32px rgba(0,0,0,.07)", padding: "1.75rem" }}>
            <button onClick={() => setMode(null)} style={{ display: "flex", alignItems: "center", gap: "6px", background: "none", border: "none", cursor: "pointer", color: "#6e6e73", fontSize: "0.8125rem", fontWeight: 600, marginBottom: "1.25rem", padding: 0, fontFamily: "Inter,sans-serif" }}>
              <svg width="14" height="14" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5M12 19l-7-7 7-7" /></svg>
              Back
            </button>

            <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "1.5rem" }}>
              <div style={{ width: "36px", height: "36px", borderRadius: "9px", background: "rgba(204,119,34,.12)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <svg width="18" height="18" fill="none" stroke="#CC7722" viewBox="0 0 24 24" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                  <path d="M15 3h4a2 2 0 012 2v14a2 2 0 01-2 2h-4" /><polyline points="10 17 15 12 10 7" /><line x1="15" y1="12" x2="3" y2="12" />
                </svg>
              </div>
              <div>
                <div style={{ fontSize: "1rem", fontWeight: 700, color: "#1c1c1e" }}>Join a Room</div>
                <div style={{ fontSize: "0.75rem", color: "#6e6e73" }}>Enter the code shared with you</div>
              </div>
            </div>

            <form onSubmit={handleSubmit}>
              <div style={{ marginBottom: "1.25rem" }}>
                <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 700, color: "#1c1c1e", marginBottom: "0.5rem" }}>Room Code</label>
                <input
                  autoFocus
                  value={code}
                  onChange={(e) => { setCode(e.target.value); setErrors((err) => ({ ...err, code: undefined })); }}
                  placeholder="e.g. a1b2c3"
                  style={{ ...inputStyle(errors.code), fontFamily: "monospace", fontSize: "1rem", letterSpacing: "0.05em" }}
                  onFocus={(e) => { e.target.style.borderColor = "#CC7722"; e.target.style.boxShadow = "0 0 0 3px rgba(204,119,34,.15)"; }}
                  onBlur={(e) => { e.target.style.borderColor = errors.code ? "#ff3b30" : "#e5e5ea"; e.target.style.boxShadow = "none"; }}
                />
                {errors.code
                  ? <p style={{ fontSize: "0.75rem", color: "#ff3b30", marginTop: "0.375rem" }}>⚠ {errors.code}</p>
                  : <p style={{ fontSize: "0.75rem", color: "#6e6e73", marginTop: "0.375rem" }}>6-character hex code (with or without #)</p>
                }
              </div>

              <button type="submit" style={{ width: "100%", background: "#1c1c1e", border: "none", borderRadius: "12px", padding: "0.875rem", fontWeight: 700, fontSize: "0.9375rem", cursor: "pointer", fontFamily: "Inter,sans-serif", color: "#fff" }}>
                Join Room →
              </button>
            </form>
          </div>
        )}

        <p style={{ textAlign: "center", fontSize: "0.75rem", color: "#aeaeb2", marginTop: "1.25rem" }}>
          No account needed · Collaborate instantly
        </p>
      </div>
    </div>
  );
}
