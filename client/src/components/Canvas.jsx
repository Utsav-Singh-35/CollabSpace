import React, { useRef, useEffect, useCallback } from "react";
import useStore from "../store/useStore";
import socket from "../socket/socket";

export default function Canvas({ roomId }) {
  const canvasRef = useRef(null);
  const isDrawing = useRef(false);
  const currentStroke = useRef(null);
  const strokesRef = useRef([]);
  const saveTimerRef = useRef(null);
  const { activeTool, penColor, penSize } = useStore();
  const startPos = useRef({ x: 0, y: 0 });

  const getPos = (e, canvas) => {
    const rect = canvas.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return { x: clientX - rect.left, y: clientY - rect.top };
  };

  const drawStroke = (ctx, stroke) => {
    ctx.save();
    ctx.strokeStyle = stroke.color;
    ctx.lineWidth = stroke.size;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    if (stroke.tool === "marker") {
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = stroke.size * 5;
    }

    if (stroke.tool === "pen" || stroke.tool === "marker") {
      if (!stroke.points || stroke.points.length < 2) { ctx.restore(); return; }
      ctx.beginPath();
      ctx.moveTo(stroke.points[0].x, stroke.points[0].y);
      for (let i = 1; i < stroke.points.length; i++) ctx.lineTo(stroke.points[i].x, stroke.points[i].y);
      ctx.stroke();
    } else if (stroke.tool === "rect") {
      ctx.beginPath();
      ctx.strokeRect(stroke.x, stroke.y, stroke.width, stroke.height);
    } else if (stroke.tool === "circle") {
      ctx.beginPath();
      ctx.arc(stroke.x, stroke.y, stroke.radius, 0, Math.PI * 2);
      ctx.stroke();
    } else if (stroke.tool === "line") {
      ctx.beginPath();
      ctx.moveTo(stroke.x, stroke.y);
      ctx.lineTo(stroke.x2, stroke.y2);
      ctx.stroke();
    }
    ctx.restore();
  };

  const redraw = useCallback((ctx, canvas) => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    strokesRef.current.forEach((s) => drawStroke(ctx, s));
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");

    const resize = () => {
      canvas.width = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
      redraw(ctx, canvas);
    };

    canvas.width = canvas.offsetWidth;
    canvas.height = canvas.offsetHeight;
    window.addEventListener("resize", resize);

    socket.on("draw-sync", ({ strokes }) => {
      strokesRef.current = strokes || [];
      redraw(ctx, canvas);
    });
    socket.on("draw-sync-event", ({ stroke }) => {
      strokesRef.current.push(stroke);
      drawStroke(ctx, stroke);
    });
    socket.on("canvas-cleared", () => {
      strokesRef.current = [];
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    });

    return () => {
      window.removeEventListener("resize", resize);
      socket.off("draw-sync");
      socket.off("draw-sync-event");
      socket.off("canvas-cleared");
    };
  }, [redraw]);

  const buildShapeStroke = (pos) => {
    const s = startPos.current;
    if (activeTool === "rect") return { ...currentStroke.current, width: pos.x - s.x, height: pos.y - s.y };
    if (activeTool === "circle") {
      const dx = pos.x - s.x, dy = pos.y - s.y;
      return { ...currentStroke.current, radius: Math.sqrt(dx * dx + dy * dy) };
    }
    if (activeTool === "line") return { ...currentStroke.current, x2: pos.x, y2: pos.y };
    return currentStroke.current;
  };

  const handleMouseDown = (e) => {
    if (activeTool === "select") return;
    const canvas = canvasRef.current;
    const pos = getPos(e, canvas);
    isDrawing.current = true;
    startPos.current = pos;
    currentStroke.current = (activeTool === "pen" || activeTool === "marker")
      ? { tool: activeTool, color: penColor, size: penSize, points: [pos] }
      : { tool: activeTool, color: penColor, size: penSize, x: pos.x, y: pos.y };
  };

  const handleMouseMove = (e) => {
    if (!isDrawing.current || activeTool === "select") return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const pos = getPos(e, canvas);
    if (activeTool === "pen" || activeTool === "marker") {
      currentStroke.current.points.push(pos);
      redraw(ctx, canvas);
      drawStroke(ctx, currentStroke.current);
    } else {
      redraw(ctx, canvas);
      drawStroke(ctx, buildShapeStroke(pos));
    }
  };

  const handleMouseUp = (e) => {
    if (!isDrawing.current || activeTool === "select") return;
    const canvas = canvasRef.current;
    const pos = getPos(e, canvas);
    isDrawing.current = false;
    const finalStroke = (activeTool === "pen" || activeTool === "marker")
      ? currentStroke.current
      : buildShapeStroke(pos);
    strokesRef.current.push(finalStroke);
    socket.emit("draw-event", { roomId, stroke: finalStroke });
    // Debounced save after drawing
    clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      socket.emit("save-room", { roomId });
    }, 3000);
    currentStroke.current = null;
  };

  return (
    <canvas
      ref={canvasRef}
      className="w-full h-full touch-none bg-white"
      style={{ cursor: activeTool === "select" ? "default" : "crosshair" }}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      onTouchStart={handleMouseDown}
      onTouchMove={handleMouseMove}
      onTouchEnd={handleMouseUp}
    />
  );
}
