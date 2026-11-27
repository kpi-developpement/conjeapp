"use client";

import { AnimatePresence, motion } from "framer-motion";
import { CalendarDays, ChevronLeft, ChevronRight, X } from "lucide-react";
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";

const MONTHS = ["Janvier", "Février", "Mars", "Avril", "Mai", "Juin", "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre"];
const DAYS = ["L", "M", "M", "J", "V", "S", "D"];

const pad = (n: number) => String(n).padStart(2, "0");
const toISO = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`;
const todayParts = () => {
  const t = new Date();
  return { y: t.getFullYear(), m: t.getMonth(), d: t.getDate() };
};

function parseISO(s: string | null | undefined) {
  if (!s) return null;
  const [y, m, d] = s.slice(0, 10).split("-").map(Number);
  if (!y || !m || !d) return null;
  return { y, m: m - 1, d };
}

export function isoToFr(s: string | null | undefined) {
  const p = parseISO(s);
  return p ? `${pad(p.d)}/${pad(p.m + 1)}/${p.y}` : "";
}

/** Accepte 15/03/2020, 15-3-20, 15.03.2020, 15032020, 2020-03-15 */
export function frToISO(input: string): string | null | "invalid" {
  const s = input.trim();
  if (!s) return null;
  let d: number, m: number, y: number;
  const iso = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  const sep = s.match(/^(\d{1,2})[/.\-\s](\d{1,2})[/.\-\s](\d{2,4})$/);
  const compact = s.match(/^(\d{2})(\d{2})(\d{4})$/);
  if (iso) [y, m, d] = [Number(iso[1]), Number(iso[2]), Number(iso[3])];
  else if (sep) [d, m, y] = [Number(sep[1]), Number(sep[2]), Number(sep[3])];
  else if (compact) [d, m, y] = [Number(compact[1]), Number(compact[2]), Number(compact[3])];
  else return "invalid";
  if (y < 100) y += y > 50 ? 1900 : 2000;
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return "invalid";
  if (y < 1900 || y > 2200) return "invalid";
  return toISO(y, m - 1, d);
}

/** Masque de saisie jj/mm/aaaa qui insère les « / » automatiquement */
function mask(raw: string, prev: string) {
  if (raw.length < prev.length) return raw; // suppression : on laisse faire
  if (/^\d{3,8}$/.test(raw)) {
    const d = raw;
    return d.slice(0, 2) + "/" + d.slice(2, 4) + (d.length > 4 ? "/" + d.slice(4) : "");
  }
  if (/^\d{2}$/.test(raw) || /^\d{1,2}\/\d{2}$/.test(raw)) return raw + "/";
  return raw.slice(0, 10);
}

type Props = {
  value: string | null | undefined;
  onChange: (iso: string | null) => void;
  placeholder?: string;
  className?: string;
  size?: "md" | "sm";
  /** Ouvre le calendrier au montage (édition inline dans le tableau) */
  autoOpen?: boolean;
  /** Appelé quand le picker se ferme (sélection, Échap, clic extérieur) */
  onDone?: () => void;
  clearable?: boolean;
  id?: string;
};

export function DatePicker({ value, onChange, placeholder = "jj/mm/aaaa", className, size = "md", autoOpen, onDone, clearable = true, id }: Props) {
  const [open, setOpen] = useState(!!autoOpen);
  const [text, setText] = useState(isoToFr(value));
  const [error, setError] = useState(false);
  const sel = parseISO(value);
  const t = todayParts();
  const [view, setView] = useState<{ y: number; m: number }>({ y: sel?.y ?? t.y, m: sel?.m ?? t.m });
  const [mode, setMode] = useState<"days" | "months" | "years">("days");
  const [pos, setPos] = useState({ left: 0, top: 0, up: false });
  const wrapRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => setText(isoToFr(value)), [value]);

  const place = useCallback(() => {
    const r = wrapRef.current?.getBoundingClientRect();
    if (!r) return;
    const W = 296, H = 360;
    const up = window.innerHeight - r.bottom < H + 12 && r.top > H + 12;
    const left = Math.max(8, Math.min(r.left, window.innerWidth - W - 8));
    setPos({ left, top: up ? r.top - 8 : r.bottom + 8, up });
  }, []);

  useLayoutEffect(() => {
    if (!open) return;
    place();
    const on = () => place();
    window.addEventListener("resize", on);
    window.addEventListener("scroll", on, true);
    return () => {
      window.removeEventListener("resize", on);
      window.removeEventListener("scroll", on, true);
    };
  }, [open, place]);

  const close = useCallback(() => {
    setOpen(false);
    setMode("days");
    onDone?.();
  }, [onDone]);

  useEffect(() => {
    if (!open) return;
    const s = parseISO(value);
    setView({ y: s?.y ?? t.y, m: s?.m ?? t.m });
    const onDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (!panelRef.current?.contains(target) && !wrapRef.current?.contains(target)) {
        commitText(true);
        close();
      }
    };
    // Échap ferme uniquement le calendrier (pas la fenêtre modale parente)
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      setText(isoToFr(value));
      close();
    };
    document.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey, true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const pick = (iso: string | null) => {
    setError(false);
    setText(isoToFr(iso));
    if (iso !== (value ?? null)) onChange(iso);
    close();
  };

  /** Valide le texte saisi au clavier. Retourne true si OK. */
  const commitText = (silent = false) => {
    const current = inputRef.current?.value ?? text;
    const r = frToISO(current);
    if (r === "invalid") {
      if (!silent) setError(true);
      else setText(isoToFr(value));
      return false;
    }
    setError(false);
    if (r !== (value ?? null)) onChange(r);
    const p = parseISO(r);
    if (p) setView({ y: p.y, m: p.m });
    return true;
  };

  const grid = useMemo(() => {
    const first = new Date(view.y, view.m, 1);
    const offset = (first.getDay() + 6) % 7; // lundi = 0
    const dim = new Date(view.y, view.m + 1, 0).getDate();
    const prevDim = new Date(view.y, view.m, 0).getDate();
    const cells: { y: number; m: number; d: number; out: boolean }[] = [];
    for (let i = 0; i < 42; i++) {
      const n = i - offset + 1;
      if (n < 1) {
        const pm = view.m === 0 ? 11 : view.m - 1;
        cells.push({ y: view.m === 0 ? view.y - 1 : view.y, m: pm, d: prevDim + n, out: true });
      } else if (n > dim) {
        const nm = view.m === 11 ? 0 : view.m + 1;
        cells.push({ y: view.m === 11 ? view.y + 1 : view.y, m: nm, d: n - dim, out: true });
      } else cells.push({ y: view.y, m: view.m, d: n, out: false });
    }
    return cells;
  }, [view]);

  const shift = (delta: number) =>
    setView((v) => {
      const m = v.m + delta;
      return { y: v.y + Math.floor(m / 12), m: ((m % 12) + 12) % 12 };
    });

  const yearStart = Math.floor(view.y / 12) * 12;
  const h = size === "sm" ? "h-8 text-[11px]" : "h-10 text-sm";

  return (
    <>
      <div
        ref={wrapRef}
        className={cn(
          "input group/date relative flex items-center gap-1.5 !p-0 pl-3 pr-1",
          h,
          error && "!border-rose-400 !shadow-[0_0_0_4px_rgba(244,63,94,0.12)]",
          open && "!border-blue-500 shadow-[var(--ring)]",
          className,
        )}
      >
        <input
          id={id}
          ref={inputRef}
          value={text}
          inputMode="numeric"
          autoComplete="off"
          placeholder={placeholder}
          onFocus={() => setError(false)}
          onChange={(e) => {
            setError(false);
            setText(mask(e.target.value, text));
          }}
          onBlur={() => {
            if (!open) commitText();
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              if (commitText()) close();
            } else if (e.key === "Escape") {
              e.preventDefault();
              setText(isoToFr(value));
              close();
            } else if (e.key === "ArrowDown" && !open) {
              e.preventDefault();
              setOpen(true);
            }
          }}
          className="h-full min-w-0 flex-1 bg-transparent pl-3 font-mono tracking-wide text-slate-800 outline-none placeholder:font-sans placeholder:text-slate-400"
        />
        {clearable && value && (
          <button
            type="button"
            tabIndex={-1}
            onClick={() => pick(null)}
            className="grid h-6 w-6 place-items-center rounded-md text-slate-400 opacity-0 transition hover:bg-rose-50 hover:text-rose-500 group-hover/date:opacity-100"
            title="Effacer la date"
          >
            <X className="h-3 w-3" />
          </button>
        )}
        <button
          type="button"
          onClick={() => (open ? close() : setOpen(true))}
          className={cn(
            "mr-1 grid place-items-center rounded-lg text-blue-600 transition hover:bg-blue-50 active:scale-90",
            size === "sm" ? "h-6 w-6" : "h-8 w-8",
            open && "bg-blue-600 text-white hover:bg-blue-600",
          )}
          title="Ouvrir le calendrier"
          aria-label="Ouvrir le calendrier"
        >
          <CalendarDays className={size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4"} />
        </button>
      </div>
      {error && size === "md" && <p className="mt-1 text-[11px] text-rose-500">Date invalide — format jj/mm/aaaa</p>}

      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {open && (
              <motion.div
                ref={panelRef}
                initial={{ opacity: 0, y: pos.up ? 8 : -8, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: pos.up ? 6 : -6, scale: 0.98 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                className="glass-strong fixed z-[130] w-[296px] overflow-hidden rounded-2xl p-3"
                style={{ left: pos.left, top: pos.top, translateY: pos.up ? "-100%" : 0, transformOrigin: pos.up ? "bottom" : "top" }}
                onKeyDown={(e) => {
                  if (e.key === "Escape") {
                    e.preventDefault();
                    close();
                  }
                }}
              >
                <div className="mb-2 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => (mode === "years" ? setView((v) => ({ ...v, y: v.y - 12 })) : mode === "months" ? setView((v) => ({ ...v, y: v.y - 1 })) : shift(-1))}
                    className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 transition hover:bg-blue-50 hover:text-blue-700 active:scale-90"
                    aria-label="Précédent"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode((m) => (m === "days" ? "months" : m === "months" ? "years" : "days"))}
                    className="rounded-lg px-3 py-1 text-sm font-semibold text-slate-800 transition hover:bg-blue-50 hover:text-blue-700"
                    title="Changer de mois / d'année"
                  >
                    {mode === "days" && <>{MONTHS[view.m]} <span className="text-blue-600">{view.y}</span></>}
                    {mode === "months" && <span className="text-blue-600">{view.y}</span>}
                    {mode === "years" && <>{yearStart} – {yearStart + 11}</>}
                  </button>
                  <button
                    type="button"
                    onClick={() => (mode === "years" ? setView((v) => ({ ...v, y: v.y + 12 })) : mode === "months" ? setView((v) => ({ ...v, y: v.y + 1 })) : shift(1))}
                    className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 transition hover:bg-blue-50 hover:text-blue-700 active:scale-90"
                    aria-label="Suivant"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>

                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={`${mode}-${mode === "days" ? `${view.y}-${view.m}` : mode === "months" ? view.y : yearStart}`}
                    initial={{ opacity: 0, x: 12 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -12 }}
                    transition={{ duration: 0.14 }}
                  >
                    {mode === "days" && (
                      <>
                        <div className="mb-1 grid grid-cols-7 text-center text-[10px] font-semibold uppercase text-slate-400">
                          {DAYS.map((d, i) => <div key={i} className="py-1">{d}</div>)}
                        </div>
                        <div className="grid grid-cols-7 gap-0.5">
                          {grid.map((c, i) => {
                            const isSel = sel && sel.y === c.y && sel.m === c.m && sel.d === c.d;
                            const isToday = t.y === c.y && t.m === c.m && t.d === c.d;
                            return (
                              <button
                                key={i}
                                type="button"
                                onClick={() => pick(toISO(c.y, c.m, c.d))}
                                className={cn(
                                  "relative grid h-9 place-items-center rounded-lg text-xs transition-all duration-150 hover:scale-110 active:scale-95",
                                  c.out ? "text-slate-300 hover:text-slate-500" : "text-slate-700 hover:bg-blue-50 hover:text-blue-700",
                                  isSel && "!bg-gradient-to-br from-blue-500 to-blue-700 font-semibold !text-white shadow-[0_6px_16px_-6px_rgba(31,85,240,0.9)]",
                                )}
                              >
                                {c.d}
                                {isToday && !isSel && <span className="absolute bottom-1 h-1 w-1 rounded-full bg-blue-500" />}
                              </button>
                            );
                          })}
                        </div>
                      </>
                    )}
                    {mode === "months" && (
                      <div className="grid grid-cols-3 gap-1.5 py-1">
                        {MONTHS.map((m, i) => (
                          <button
                            key={m}
                            type="button"
                            onClick={() => { setView((v) => ({ ...v, m: i })); setMode("days"); }}
                            className={cn(
                              "rounded-xl py-3 text-xs font-medium transition hover:bg-blue-50 hover:text-blue-700 active:scale-95",
                              view.m === i ? "bg-blue-600 text-white hover:bg-blue-600 hover:text-white" : "text-slate-600",
                            )}
                          >
                            {m.slice(0, 4)}.
                          </button>
                        ))}
                      </div>
                    )}
                    {mode === "years" && (
                      <div className="grid grid-cols-3 gap-1.5 py-1">
                        {Array.from({ length: 12 }, (_, i) => yearStart + i).map((y) => (
                          <button
                            key={y}
                            type="button"
                            onClick={() => { setView((v) => ({ ...v, y })); setMode("months"); }}
                            className={cn(
                              "rounded-xl py-3 font-mono text-xs font-medium transition hover:bg-blue-50 hover:text-blue-700 active:scale-95",
                              view.y === y ? "bg-blue-600 text-white hover:bg-blue-600 hover:text-white" : "text-slate-600",
                              y === t.y && view.y !== y && "ring-1 ring-blue-300",
                            )}
                          >
                            {y}
                          </button>
                        ))}
                      </div>
                    )}
                  </motion.div>
                </AnimatePresence>

                <div className="mt-2 flex items-center justify-between border-t border-blue-900/[0.07] pt-2">
                  <button
                    type="button"
                    onClick={() => pick(toISO(t.y, t.m, t.d))}
                    className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-blue-700 transition hover:bg-blue-50 active:scale-95"
                  >
                    Aujourd&apos;hui
                  </button>
                  <span className="text-[10px] text-slate-400">Saisie libre : jj/mm/aaaa</span>
                  {clearable && (
                    <button
                      type="button"
                      onClick={() => pick(null)}
                      className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-500 transition hover:bg-rose-50 hover:text-rose-600 active:scale-95"
                    >
                      Effacer
                    </button>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </>
  );
}
