"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Check, ChevronDown, Plus, Search } from "lucide-react";
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { cn, normalize } from "@/lib/utils";

export function Highlight({ text, query }: { text: string; query: string }) {
  if (!query) return <>{text}</>;
  const n = normalize(text);
  const q = normalize(query);
  const i = n.indexOf(q);
  if (i < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, i)}
      <mark className="rounded bg-blue-500/30 px-0.5 text-slate-900">{text.slice(i, i + q.length)}</mark>
      {text.slice(i + q.length)}
    </>
  );
}

type Props<T> = {
  items: T[];
  value?: string | number | null;
  getKey: (t: T) => string | number;
  getLabel: (t: T) => string;
  /** Texte utilisé pour la recherche (par défaut : label) */
  getSearch?: (t: T) => string;
  renderItem?: (t: T, ctx: { active: boolean; selected: boolean; query: string }) => React.ReactNode;
  onSelect: (t: T) => void;
  onCreate?: (query: string) => void | Promise<void>;
  createLabel?: (q: string) => string;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyText?: string;
  /** Trigger personnalisé ; sinon un champ style input */
  trigger?: (ctx: { open: boolean; selected: T | undefined }) => React.ReactNode;
  className?: string;
  panelWidth?: number;
  disabled?: boolean;
  isDisabled?: (t: T) => boolean;
  disabledHint?: string;
  header?: React.ReactNode;
};

export function Combobox<T>({
  items, value, getKey, getLabel, getSearch, renderItem, onSelect, onCreate, createLabel,
  placeholder = "Sélectionner…", searchPlaceholder = "Rechercher…", emptyText = "Aucun résultat",
  trigger, className, panelWidth, disabled, isDisabled, disabledHint, header,
}: Props<T>) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const [pos, setPos] = useState<{ left: number; top: number; width: number; up: boolean }>({ left: 0, top: 0, width: 280, up: false });
  const triggerRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const selected = useMemo(() => items.find((i) => getKey(i) === value), [items, value, getKey]);

  const filtered = useMemo(() => {
    const nq = normalize(q.trim());
    if (!nq) return items;
    const terms = nq.split(/\s+/);
    return items.filter((i) => {
      const s = normalize(getSearch ? getSearch(i) : getLabel(i));
      return terms.every((t) => s.includes(t));
    });
  }, [items, q, getSearch, getLabel]);

  const canCreate = !!onCreate && q.trim().length > 0 && !items.some((i) => normalize(getLabel(i)) === normalize(q.trim()));
  const total = filtered.length + (canCreate ? 1 : 0);

  const place = useCallback(() => {
    const r = triggerRef.current?.getBoundingClientRect();
    if (!r) return;
    const width = Math.max(panelWidth ?? r.width, 260);
    const spaceBelow = window.innerHeight - r.bottom;
    const up = spaceBelow < 340 && r.top > spaceBelow;
    const left = Math.min(r.left, window.innerWidth - width - 12);
    setPos({ left: Math.max(12, left), top: up ? r.top - 6 : r.bottom + 6, width, up });
  }, [panelWidth]);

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

  useEffect(() => {
    if (!open) return;
    setQ("");
    const idx = selected ? Math.max(0, items.indexOf(selected)) : 0;
    setActive(idx);
    setTimeout(() => inputRef.current?.focus(), 20);
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (!panelRef.current?.contains(t) && !triggerRef.current?.contains(t)) setOpen(false);
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault(); // n'enferme pas la modale parente
      setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onEsc, true);
    return () => {
      document.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onEsc, true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => setActive(0), [q]);

  useEffect(() => {
    const el = listRef.current?.querySelector<HTMLElement>(`[data-idx="${active}"]`);
    el?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const choose = async (idx: number) => {
    if (idx < filtered.length) {
      const it = filtered[idx];
      if (isDisabled?.(it)) return;
      onSelect(it);
      setOpen(false);
    } else if (canCreate) {
      await onCreate?.(q.trim());
      setOpen(false);
    }
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(total - 1, a + 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(0, a - 1)); }
    else if (e.key === "Enter") { e.preventDefault(); choose(active); }
    else if (e.key === "Escape") { e.preventDefault(); setOpen(false); }
    else if (e.key === "Tab") setOpen(false);
  };

  return (
    <>
      <div
        ref={triggerRef}
        className={cn("min-w-0", className)}
        onClick={() => !disabled && setOpen((o) => !o)}
        onKeyDown={(e) => {
          if (!open && (e.key === "Enter" || e.key === "ArrowDown" || e.key === " ")) { e.preventDefault(); setOpen(true); }
        }}
        tabIndex={trigger ? 0 : -1}
      >
        {trigger ? (
          trigger({ open, selected })
        ) : (
          <button
            type="button"
            disabled={disabled}
            className={cn("input flex items-center justify-between gap-2 text-left", open && "border-blue-400/70 ring-4 ring-blue-500/15")}
          >
            <span className={cn("truncate", !selected && "text-slate-500")}>{selected ? getLabel(selected) : placeholder}</span>
            <ChevronDown className={cn("h-4 w-4 shrink-0 text-slate-500 transition-transform", open && "rotate-180")} />
          </button>
        )}
      </div>

      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {open && (
              <motion.div
                ref={panelRef}
                initial={{ opacity: 0, y: pos.up ? 8 : -8, scale: 0.97, filter: "blur(4px)" }}
                animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
                exit={{ opacity: 0, y: pos.up ? 6 : -6, scale: 0.98, filter: "blur(3px)" }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                className="glass-strong fixed z-[120] overflow-hidden rounded-2xl"
                style={{ left: pos.left, top: pos.top, width: pos.width, translateY: pos.up ? "-100%" : 0, transformOrigin: pos.up ? "bottom" : "top" }}
                onKeyDown={onKey}
              >
                <div className="relative border-b border-blue-900/[0.07] p-2">
                  <Search className="pointer-events-none absolute left-5 top-1/2 h-4 w-4 -translate-y-1/2 text-blue-600/70" />
                  <input
                    ref={inputRef}
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                    placeholder={searchPlaceholder}
                    className="w-full rounded-xl bg-blue-950/[0.04] py-2 pl-9 pr-3 text-sm text-slate-900 outline-none placeholder:text-slate-500 focus:bg-blue-950/[0.07]"
                  />
                  <span className="pointer-events-none absolute right-5 top-1/2 -translate-y-1/2 rounded-md border border-blue-900/10 px-1.5 text-[10px] text-slate-500">
                    {filtered.length}
                  </span>
                </div>
                {header}
                <div ref={listRef} className="max-h-72 overflow-y-auto p-1.5">
                  {filtered.length === 0 && !canCreate && <div className="px-3 py-8 text-center text-sm text-slate-500">{emptyText}</div>}
                  {filtered.map((it, idx) => {
                    const isSel = selected ? getKey(selected) === getKey(it) : false;
                    const isAct = idx === active;
                    const dis = isDisabled?.(it) ?? false;
                    return (
                      <div
                        key={getKey(it)}
                        data-idx={idx}
                        onMouseEnter={() => setActive(idx)}
                        onClick={() => choose(idx)}
                        title={dis ? disabledHint : undefined}
                        className={cn(
                          "relative flex cursor-pointer items-center gap-2 rounded-xl px-2.5 py-2 text-sm transition-colors",
                          dis ? "cursor-not-allowed opacity-40" : isAct ? "text-slate-900" : "text-slate-600",
                        )}
                      >
                        {isAct && !dis && (
                          <motion.div
                            layoutId="combo-active"
                            className="absolute inset-0 rounded-xl bg-gradient-to-r from-blue-500/20 to-sky-500/10 ring-1 ring-blue-400/25"
                            transition={{ type: "spring", stiffness: 500, damping: 35 }}
                          />
                        )}
                        <div className="relative flex min-w-0 flex-1 items-center gap-2">
                          {renderItem ? renderItem(it, { active: isAct, selected: isSel, query: q }) : (
                            <span className="truncate"><Highlight text={getLabel(it)} query={q} /></span>
                          )}
                        </div>
                        {isSel && <Check className="relative h-4 w-4 shrink-0 text-blue-600" />}
                      </div>
                    );
                  })}
                  {canCreate && (
                    <div
                      data-idx={filtered.length}
                      onMouseEnter={() => setActive(filtered.length)}
                      onClick={() => choose(filtered.length)}
                      className={cn(
                        "mt-1 flex cursor-pointer items-center gap-2 rounded-xl border border-dashed px-2.5 py-2 text-sm transition",
                        active === filtered.length ? "border-blue-400/60 bg-blue-500/15 text-slate-900" : "border-blue-900/10 text-slate-500",
                      )}
                    >
                      <Plus className="h-4 w-4 text-blue-600" />
                      {createLabel ? createLabel(q.trim()) : <>Créer « <b className="text-slate-900">{q.trim()}</b> »</>}
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-3 border-t border-blue-900/[0.06] px-3 py-1.5 text-[10px] text-slate-500">
                  <span><kbd className="rounded border border-blue-900/10 px-1">↑↓</kbd> naviguer</span>
                  <span><kbd className="rounded border border-blue-900/10 px-1">↵</kbd> choisir</span>
                  <span><kbd className="rounded border border-blue-900/10 px-1">esc</kbd> fermer</span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </>
  );
}
