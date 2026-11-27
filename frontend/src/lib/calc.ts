/**
 * Miroir TypeScript des formules Excel (identique à CongeCalculator.java) :
 * recalcul instantané dans l'interface pendant la saisie.
 */
import type { Calc } from "./types";

type D = { y: number; m: number; d: number };

function parse(s: string | null | undefined): D | null {
  if (!s) return null;
  const [y, m, d] = s.slice(0, 10).split("-").map(Number);
  if (!y || !m || !d) return null;
  return { y, m, d };
}
const utc = (x: D) => Date.UTC(x.y, x.m - 1, x.d);
const days = (a: D, b: D) => Math.round((utc(b) - utc(a)) / 86400000);
const plusDays = (x: D, n: number): D => {
  const t = new Date(utc(x) + n * 86400000);
  return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() };
};

export function todayISO(): string {
  const t = new Date();
  return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`;
}

/** DATEDIF(start, end, "m") — null si start > end (#NOMBRE! dans Excel) */
export function datedifM(a: D | null, b: D | null): number | null {
  if (!a || !b || utc(a) > utc(b)) return null;
  let months = (b.y - a.y) * 12 + (b.m - a.m);
  if (b.d < a.d) months--;
  return months;
}

/** IF(L<5,0,IF(L<11,1.5,IF(L<16,3,IF(L<21,4.5,IF(L<26,6))))) */
export function ancienBonus(l: number): number {
  if (l < 5) return 0;
  if (l < 11) return 1.5;
  if (l < 16) return 3;
  if (l < 21) return 4.5;
  if (l < 26) return 6;
  return 0;
}

export function compute(input: {
  dateAnciennete: string | null;
  dateEmbauche: string | null;
  dateReference: string | null;
  dateExercice: string | null;
  mois: number[];
  today?: string;
}): Calc {
  const E = parse(input.dateAnciennete);
  const F = parse(input.dateEmbauche);
  const H = parse(input.dateReference);
  const I = parse(input.dateExercice);
  const T = parse(input.today ?? todayISO());

  const J = datedifM(F, T);
  const K = H && F ? Math.trunc(days(F, H) / 30) : null;
  const L = H && E ? days(E, H) / 360 : null;
  const M = H && F ? days(F, H) / 365 : null;
  let N: string | null = null;
  if (H && I) {
    const m = datedifM(H, plusDays(I, 1));
    if (m != null) N = `${Math.floor(m / 12)}ans${m % 12}mois`;
  }
  const O = datedifM(H, T);
  const P = O == null ? null : O * 1.5;
  const Q = L == null ? null : ancienBonus(L);
  const R = J == null ? null : 1.5 * J - 3.5;
  const total = input.mois.reduce((s, v) => s + (Number(v) || 0), 0);
  const AE = R == null || Q == null ? null : R + Q - total;

  return {
    nbMois2025: J,
    nbMois: K,
    ancienDec: L,
    nrAnnReel: M,
    nrMoisLabel: N,
    nrMois: O,
    droit: P,
    ancien: Q,
    reliquat: R,
    totalPris: total,
    banque: AE,
  };
}

/** Formules Excel affichées dans les infobulles des colonnes calculées */
export const FORMULAS: Record<string, string> = {
  nbMois2025: '=DATEDIF(F, TODAY(), "m")',
  nbMois: "=ROUNDDOWN((H-F)/30, 0)",
  ancienDec: "=(H-E)/360",
  nrAnnReel: "=(H-F)/365",
  nrMoisLabel: '=DATEDIF(H, I+1, "y") & "ans" & DATEDIF(H, I+1, "ym") & "mois"',
  nrMois: '=DATEDIF(H, TODAY(), "m")',
  droit: "=O * 1.5",
  ancien: "=IF(L<5,0,IF(L<11,1.5,IF(L<16,3,IF(L<21,4.5,IF(L<26,6)))))",
  reliquat: "=1.5*J - 3.5",
  banque: "=(R+Q) - SOMME(JAN:DÉC)",
};
