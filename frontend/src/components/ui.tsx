"use client";

import { AnimatePresence, motion, useMotionValue, useSpring, useTransform, animate } from "framer-motion";
import { Loader2, X } from "lucide-react";
import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { avatarGradient, cn, initials } from "@/lib/utils";

/* ------------------------------------------------------------------ Button */

type BtnProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "ghost" | "outline" | "danger" | "subtle";
  size?: "sm" | "md" | "icon";
  loading?: boolean;
  magnetic?: boolean;
};

export function Button({ variant = "primary", size = "md", loading, magnetic = true, className, children, onClick, ...rest }: BtnProps) {
  const ref = useRef<HTMLButtonElement>(null);
  const x = useSpring(0, { stiffness: 300, damping: 18 });
  const y = useSpring(0, { stiffness: 300, damping: 18 });
  const [ripples, setRipples] = useState<{ id: number; x: number; y: number }[]>([]);

  const onMove = (e: React.PointerEvent) => {
    if (!magnetic || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    x.set((e.clientX - r.left - r.width / 2) * 0.18);
    y.set((e.clientY - r.top - r.height / 2) * 0.25);
  };
  const reset = () => { x.set(0); y.set(0); };

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const id = Date.now();
    setRipples((p) => [...p, { id, x: e.clientX - r.left, y: e.clientY - r.top }]);
    setTimeout(() => setRipples((p) => p.filter((q) => q.id !== id)), 650);
    onClick?.(e);
  };

  const variants = {
    primary:
      "text-white bg-gradient-to-br from-blue-500 via-blue-600 to-blue-700 shadow-[0_8px_24px_-10px_rgba(31,85,240,0.8),inset_0_1px_0_rgba(255,255,255,0.35)] hover:shadow-[0_12px_32px_-10px_rgba(31,85,240,0.95),inset_0_1px_0_rgba(255,255,255,0.4)] hover:brightness-110 border border-blue-700/40",
    ghost: "text-slate-600 hover:text-blue-700 hover:bg-blue-50",
    outline: "text-slate-700 border border-blue-900/12 bg-white shadow-[0_1px_2px_rgba(11,31,92,0.05)] hover:border-blue-400/50 hover:text-blue-700 hover:bg-blue-50/60",
    danger: "text-white bg-gradient-to-br from-rose-500 to-rose-600 border border-rose-700/30 shadow-[0_8px_24px_-10px_rgba(244,63,94,0.7)]",
    subtle: "text-blue-700 bg-blue-50 border border-blue-200 hover:bg-blue-100 hover:border-blue-300",
  } as const;
  const sizes = { sm: "h-8 px-3 text-xs gap-1.5", md: "h-10 px-4 text-sm gap-2", icon: "h-9 w-9 justify-center" } as const;

  return (
    <motion.button
      ref={ref}
      style={{ x, y }}
      whileTap={{ scale: 0.95 }}
      onPointerMove={onMove}
      onPointerLeave={reset}
      onClick={handleClick}
      disabled={loading || rest.disabled}
      className={cn(
        "relative inline-flex select-none items-center overflow-hidden rounded-xl font-medium transition-[background,box-shadow,border-color,color] duration-200 disabled:cursor-not-allowed disabled:opacity-50",
        variants[variant],
        sizes[size],
        className,
      )}
      {...(rest as React.ComponentProps<typeof motion.button>)}
    >
      {ripples.map((r) => (
        <motion.span
          key={r.id}
          initial={{ scale: 0, opacity: 0.45 }}
          animate={{ scale: 28, opacity: 0 }}
          transition={{ duration: 0.65, ease: "easeOut" }}
          className={cn("pointer-events-none absolute h-3 w-3 rounded-full", variant === "primary" || variant === "danger" ? "bg-white" : "bg-blue-500/40")}
          style={{ left: r.x - 6, top: r.y - 6 }}
        />
      ))}
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </motion.button>
  );
}

/* ------------------------------------------------------------------ SpotlightCard */

export function Card({ className, children, spotlight = true, ...rest }: React.HTMLAttributes<HTMLDivElement> & { spotlight?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!spotlight || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    ref.current.style.setProperty("--mx", `${e.clientX - r.left}px`);
    ref.current.style.setProperty("--my", `${e.clientY - r.top}px`);
  };
  return (
    <div ref={ref} onPointerMove={onMove} className={cn("glass rounded-2xl", spotlight && "spotlight-border", className)} {...rest}>
      {children}
    </div>
  );
}

/* ------------------------------------------------------------------ Tilt */

export function Tilt({ children, className, max = 6 }: { children: React.ReactNode; className?: string; max?: number }) {
  const rx = useMotionValue(0);
  const ry = useMotionValue(0);
  const srx = useSpring(rx, { stiffness: 200, damping: 20 });
  const sry = useSpring(ry, { stiffness: 200, damping: 20 });
  return (
    <motion.div
      className={className}
      style={{ rotateX: srx, rotateY: sry, transformPerspective: 900 }}
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        ry.set(((e.clientX - r.left) / r.width - 0.5) * max * 2);
        rx.set(-((e.clientY - r.top) / r.height - 0.5) * max * 2);
      }}
      onPointerLeave={() => { rx.set(0); ry.set(0); }}
    >
      {children}
    </motion.div>
  );
}

/* ------------------------------------------------------------------ AnimatedNumber */

export function AnimatedNumber({ value, decimals = 0, suffix = "", className }: { value: number; decimals?: number; suffix?: string; className?: string }) {
  const mv = useMotionValue(0);
  const text = useTransform(mv, (v) =>
    v.toLocaleString("fr-FR", { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) + suffix,
  );
  useEffect(() => {
    const c = animate(mv, value, { duration: 1.2, ease: [0.16, 1, 0.3, 1] });
    return c.stop;
  }, [value, mv]);
  return <motion.span className={className}>{text}</motion.span>;
}

/* ------------------------------------------------------------------ Avatar */

export function Avatar({ name, size = 32, className }: { name: string; size?: number; className?: string }) {
  return (
    <div
      className={cn("relative grid shrink-0 place-items-center rounded-full bg-gradient-to-br font-semibold text-white shadow-md shadow-blue-900/10 ring-2 ring-white", avatarGradient(name), className)}
      style={{ width: size, height: size, fontSize: size * 0.36 }}
    >
      {initials(name)}
    </div>
  );
}

/* ------------------------------------------------------------------ Badge */

export function Badge({ color, children, className }: { color?: string | null; children: React.ReactNode; className?: string }) {
  const c = color ?? "#2f6bff";
  return (
    <span
      className={cn("inline-flex max-w-full items-center gap-1.5 truncate rounded-full border px-2.5 py-0.5 text-[11px] font-medium", className)}
      style={{ color: `color-mix(in srgb, ${c} 72%, #0b1a3a)`, borderColor: `${c}38`, background: `${c}12` }}
    >
      <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: c, boxShadow: `0 0 6px ${c}90` }} />
      <span className="truncate">{children}</span>
    </span>
  );
}

/* ------------------------------------------------------------------ Modal */

export function Modal({ open, onClose, title, subtitle, children, width = 560, icon }: {
  open: boolean; onClose: () => void; title: string; subtitle?: string; children: React.ReactNode; width?: number; icon?: React.ReactNode;
}) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && !e.defaultPrevented && onClose();
    if (open) window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [open, onClose]);
  if (!mounted) return null;
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[80] grid place-items-center p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <motion.div className="absolute inset-0 bg-blue-950/20 backdrop-blur-[6px]" onClick={onClose} />
          <motion.div
            role="dialog"
            className="glass-strong relative max-h-[90vh] w-full overflow-y-auto rounded-3xl p-6"
            style={{ maxWidth: width }}
            initial={{ opacity: 0, scale: 0.94, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 10 }}
            transition={{ type: "spring", stiffness: 320, damping: 28 }}
          >
            <div className="pointer-events-none absolute inset-x-10 -top-px h-px bg-gradient-to-r from-transparent via-blue-400/70 to-transparent" />
            <div className="mb-5 flex items-start gap-3">
              {icon && <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blue-500/15 text-blue-600 ring-1 ring-blue-400/30">{icon}</div>}
              <div className="flex-1">
                <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
                {subtitle && <p className="mt-0.5 text-sm text-slate-500">{subtitle}</p>}
              </div>
              <button onClick={onClose} className="rounded-lg p-1.5 text-slate-500 transition hover:rotate-90 hover:bg-blue-950/10 hover:text-slate-900">
                <X className="h-4 w-4" />
              </button>
            </div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

/* ------------------------------------------------------------------ Tooltip */

export function Tip({ content, children, side = "top" }: { content: React.ReactNode; children: React.ReactNode; side?: "top" | "bottom" }) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const ref = useRef<HTMLSpanElement>(null);
  const show = () => {
    const r = ref.current?.getBoundingClientRect();
    if (r) setPos({ x: r.left + r.width / 2, y: side === "top" ? r.top : r.bottom });
    setOpen(true);
  };
  return (
    <span ref={ref} onMouseEnter={show} onMouseLeave={() => setOpen(false)} className="inline-flex">
      {children}
      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {open && (
              <motion.div
                initial={{ opacity: 0, y: side === "top" ? 6 : -6, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.15 }}
                className="glass-strong pointer-events-none fixed z-[100] max-w-xs rounded-lg px-2.5 py-1.5 text-xs text-slate-700"
                style={{ left: pos.x, top: pos.y, translateX: "-50%", translateY: side === "top" ? "calc(-100% - 8px)" : "8px" }}
              >
                {content}
              </motion.div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </span>
  );
}

/* ------------------------------------------------------------------ Skeleton / Empty */

export function Skeleton({ className }: { className?: string }) {
  return (
    <div className={cn("animate-pulse rounded-xl bg-blue-950/[0.05]", className)} />
  );
}

export function PageHeader({ title, subtitle, icon, actions }: { title: string; subtitle?: string; icon?: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      className="mb-6 flex flex-wrap items-end justify-between gap-4"
    >
      <div className="flex items-center gap-4">
        {icon && (
          <motion.div
            whileHover={{ rotate: -6, scale: 1.06 }}
            className="relative grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-blue-500 to-blue-700 text-white shadow-[0_10px_28px_-10px_rgba(31,85,240,0.9),inset_0_1px_0_rgba(255,255,255,0.35)]"
          >
            <div className="absolute -inset-1 -z-10 rounded-[18px] bg-blue-400/30 blur-lg" />
            <span className="relative">{icon}</span>
          </motion.div>
        )}
        <div>
          <h1 className="text-gradient text-2xl font-bold tracking-tight md:text-[2rem]">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
        </div>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </motion.div>
  );
}

export function Field({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={cn("block", className)}>
      <span className="label">{label}</span>
      {children}
    </label>
  );
}
