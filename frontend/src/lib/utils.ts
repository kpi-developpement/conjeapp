import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const MOIS = ["JAN", "FÉV", "MAR", "AVR", "MAI", "JUI", "JUIL", "AOÛ", "SEP", "OCT", "NOV", "DÉC"];

export function fmtDate(s: string | null | undefined): string {
  if (!s) return "—";
  const [y, m, d] = s.slice(0, 10).split("-");
  return `${d}/${m}/${y}`;
}

export function fmtNum(n: number | null | undefined, digits = 2): string {
  if (n == null || Number.isNaN(n)) return "—";
  if (Number.isInteger(n)) return String(n);
  return n.toLocaleString("fr-FR", { minimumFractionDigits: 0, maximumFractionDigits: digits });
}

export function initials(name: string): string {
  const p = name.trim().split(/\s+/);
  return ((p[0]?.[0] ?? "") + (p[1]?.[0] ?? "")).toUpperCase();
}

const AVATAR_GRADIENTS = [
  "from-blue-500 to-blue-700",
  "from-sky-400 to-blue-600",
  "from-indigo-400 to-blue-600",
  "from-cyan-400 to-sky-600",
  "from-blue-400 to-indigo-600",
  "from-sky-500 to-indigo-500",
  "from-slate-500 to-blue-700",
  "from-teal-400 to-sky-600",
];

export function avatarGradient(seed: string): string {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return AVATAR_GRADIENTS[h % AVATAR_GRADIENTS.length];
}

export function normalize(s: string): string {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

export function yearsSince(iso: string | null): number | null {
  if (!iso) return null;
  const d = new Date(iso);
  return (Date.now() - d.getTime()) / (365.25 * 86400000);
}
