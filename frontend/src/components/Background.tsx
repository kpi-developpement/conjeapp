"use client";

import { motion, useMotionValue, useSpring, useReducedMotion, useTransform } from "framer-motion";
import { useEffect, useRef } from "react";

/**
 * Fond interactif « Horizon 2080 » (blanc + bleu) :
 * - aurores bleues très douces qui dérivent lentement
 * - sol en grille perspective qui défile vers l'horizon et réagit à la souris (parallaxe)
 * - réseau de particules bleues : attirées par le curseur, ondes de choc au clic
 * - halo lumineux qui suit le curseur
 */
export function Background() {
  const reduce = useReducedMotion();
  const mx = useMotionValue(-600);
  const my = useMotionValue(-600);
  const sx = useSpring(mx, { stiffness: 120, damping: 22, mass: 0.5 });
  const sy = useSpring(my, { stiffness: 120, damping: 22, mass: 0.5 });
  const px = useMotionValue(0);
  const spx = useSpring(px, { stiffness: 60, damping: 20 });
  const gridX = useTransform(spx, (v) => v * -24);
  const auroraX = useTransform(spx, (v) => v * 30);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mouse = useRef({ x: -9999, y: -9999 });
  const ripples = useRef<{ x: number; y: number; r: number; alpha: number }[]>([]);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      mx.set(e.clientX - 300);
      my.set(e.clientY - 300);
      px.set(e.clientX / window.innerWidth - 0.5);
      mouse.current = { x: e.clientX, y: e.clientY };
    };
    const onDown = (e: PointerEvent) => {
      if (reduce) return;
      ripples.current.push({ x: e.clientX, y: e.clientY, r: 4, alpha: 0.5 });
    };
    const onLeave = () => (mouse.current = { x: -9999, y: -9999 });
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerdown", onDown);
    document.addEventListener("pointerleave", onLeave);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      document.removeEventListener("pointerleave", onLeave);
    };
  }, [mx, my, px, reduce]);

  useEffect(() => {
    if (reduce) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    let w = 0, h = 0, raf = 0, visible = true;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    type P = { x: number; y: number; vx: number; vy: number; r: number; tone: number };
    let pts: P[] = [];

    const resize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.min(90, Math.floor((w * h) / 20000));
      pts = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.3,
        vy: (Math.random() - 0.5) * 0.3,
        r: Math.random() * 1.6 + 0.8,
        tone: Math.random(),
      }));
    };
    resize();
    window.addEventListener("resize", resize);
    const onVis = () => {
      visible = document.visibilityState === "visible";
      if (visible) raf = requestAnimationFrame(tick);
    };
    document.addEventListener("visibilitychange", onVis);

    const LINK = 130;
    const tick = () => {
      if (!visible) return;
      ctx.clearRect(0, 0, w, h);
      const { x: mxp, y: myp } = mouse.current;

      for (let i = ripples.current.length - 1; i >= 0; i--) {
        const rp = ripples.current[i];
        rp.r += 6;
        rp.alpha *= 0.935;
        if (rp.alpha < 0.01) { ripples.current.splice(i, 1); continue; }
        ctx.strokeStyle = `rgba(47,107,255,${rp.alpha})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = `rgba(56,189,248,${rp.alpha * 0.6})`;
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.r * 0.6, 0, Math.PI * 2);
        ctx.stroke();
      }

      for (const p of pts) {
        const dx = mxp - p.x, dy = myp - p.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < 200 * 200) {
          const d = Math.sqrt(d2) + 0.01;
          const f = (1 - d / 200) * 0.03; // légère attraction
          p.vx += (dx / d) * f;
          p.vy += (dy / d) * f;
        }
        for (const rp of ripples.current) {
          const rdx = p.x - rp.x, rdy = p.y - rp.y;
          const rd = Math.hypot(rdx, rdy);
          if (Math.abs(rd - rp.r) < 26 && rd > 1) {
            p.vx += (rdx / rd) * 0.4;
            p.vy += (rdy / rd) * 0.4;
          }
        }
        p.vx = p.vx * 0.975 + (Math.random() - 0.5) * 0.012;
        p.vy = p.vy * 0.975 + (Math.random() - 0.5) * 0.012;
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < -10) p.x = w + 10; else if (p.x > w + 10) p.x = -10;
        if (p.y < -10) p.y = h + 10; else if (p.y > h + 10) p.y = -10;
      }

      for (let i = 0; i < pts.length; i++) {
        const a = pts[i];
        for (let j = i + 1; j < pts.length; j++) {
          const b = pts[j];
          const dx = a.x - b.x, dy = a.y - b.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < LINK * LINK) {
            const ratio = 1 - Math.sqrt(d2) / LINK;
            const near = Math.hypot(a.x - mxp, a.y - myp) < 220;
            ctx.strokeStyle = near ? `rgba(31,85,240,${0.45 * ratio})` : `rgba(47,107,255,${0.12 * ratio})`;
            ctx.lineWidth = near ? 1 : 0.6;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }
      for (const p of pts) {
        const near = Math.hypot(p.x - mxp, p.y - myp) < 220;
        ctx.fillStyle = near ? "rgba(31,85,240,0.9)" : p.tone > 0.5 ? "rgba(47,107,255,0.4)" : "rgba(56,189,248,0.45)";
        ctx.beginPath();
        ctx.arc(p.x, p.y, near ? p.r + 0.8 : p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [reduce]);

  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      style={{ background: "linear-gradient(180deg, #ffffff 0%, #f5f9ff 45%, #e9f1ff 100%)" }}
    >
      {/* Aurores bleues */}
      <motion.div style={{ x: auroraX }} className="absolute inset-0">
        <div className="absolute -left-[10%] -top-[25%] h-[70vh] w-[60vw] rounded-full bg-blue-400/20 blur-[120px] animate-aurora" />
        <div
          className="absolute -right-[12%] top-[0%] h-[60vh] w-[55vw] rounded-full bg-sky-300/25 blur-[120px] animate-aurora"
          style={{ animationDelay: "-6s", animationDuration: "22s" }}
        />
        <div
          className="absolute bottom-[-25%] left-[25%] h-[55vh] w-[55vw] rounded-full bg-indigo-300/20 blur-[130px] animate-aurora"
          style={{ animationDelay: "-11s", animationDuration: "26s" }}
        />
      </motion.div>

      {/* Sol en grille perspective (horizon) */}
      <div className="absolute inset-x-0 bottom-0 h-[55vh] overflow-hidden" style={{ perspective: "520px" }}>
        <motion.div
          className="absolute -inset-x-1/2 bottom-[-20%] h-[160%]"
          style={{
            x: gridX,
            rotateX: 62,
            transformOrigin: "center bottom",
            backgroundImage:
              "linear-gradient(rgba(47,107,255,0.22) 1px, transparent 1px), linear-gradient(90deg, rgba(47,107,255,0.22) 1px, transparent 1px)",
            backgroundSize: "64px 64px",
            animation: reduce ? undefined : "grid-run 3.2s linear infinite",
            maskImage: "linear-gradient(to top, black 10%, transparent 85%)",
            WebkitMaskImage: "linear-gradient(to top, black 10%, transparent 85%)",
          }}
        />
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-blue-400/60 to-transparent" />
      </div>

      {/* Grille fine du haut */}
      <div
        className="absolute inset-0 opacity-60"
        style={{
          backgroundImage:
            "linear-gradient(rgba(11,31,92,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(11,31,92,0.035) 1px, transparent 1px)",
          backgroundSize: "44px 44px",
          maskImage: "radial-gradient(ellipse 80% 60% at 50% 0%, black 30%, transparent 80%)",
          WebkitMaskImage: "radial-gradient(ellipse 80% 60% at 50% 0%, black 30%, transparent 80%)",
        }}
      />

      <canvas ref={canvasRef} className="absolute inset-0" />

      {/* Halo curseur */}
      <motion.div
        className="absolute h-[600px] w-[600px] rounded-full"
        style={{
          x: sx,
          y: sy,
          background: "radial-gradient(circle, rgba(47,107,255,0.13) 0%, rgba(56,189,248,0.07) 35%, transparent 68%)",
        }}
      />

      <style>{`@keyframes grid-run { from { background-position: 0 0; } to { background-position: 0 64px; } }`}</style>
    </div>
  );
}
