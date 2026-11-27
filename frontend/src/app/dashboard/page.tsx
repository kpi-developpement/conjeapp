"use client";

import { motion } from "framer-motion";
import {
  AlertTriangle,
  Award,
  BarChart3,
  Briefcase,
  CalendarClock,
  Flame,
  PiggyBank,
  TrendingDown,
  TrendingUp,
  Users,
} from "lucide-react";
import React, { useCallback, useEffect, useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { toast } from "sonner";
import { useStore } from "@/components/store";
import { AnimatedNumber, Avatar, Badge, Card, PageHeader, Skeleton, Tilt } from "@/components/ui";
import { api } from "@/lib/api";
import type { Dashboard } from "@/lib/types";
import { cn, fmtNum } from "@/lib/utils";

const PIE_COLORS = ["#1f55f0", "#38bdf8", "#6366f1", "#0ea5e9", "#93b8ff", "#0b1f5c", "#60a5fa", "#14b8a6"];

function ChartTip({ active, payload, label }: { active?: boolean; payload?: { name: string; value: number; color: string }[]; label?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="glass-strong rounded-xl px-3 py-2 text-xs">
      {label && <div className="mb-1 font-semibold text-slate-900">{label}</div>}
      {payload.map((p, i) => (
        <div key={i} className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-slate-600">
            <span className="h-2 w-2 rounded-full" style={{ background: p.color }} />
            {p.name}
          </span>
          <span className="font-mono font-semibold text-slate-900">{fmtNum(p.value, 1)}</span>
        </div>
      ))}
    </div>
  );
}

export default function DashboardPage() {
  const { exercice, version } = useStore();
  const [data, setData] = useState<Dashboard | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!exercice) return;
    setLoading(true);
    try {
      setData(await api.dashboard(exercice.id));
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [exercice]);

  useEffect(() => {
    load();
  }, [load, version]);

  if (loading || !data) {
    return (
      <div className="space-y-6">
        <PageHeader title="Tableau de bord analytique" subtitle="Chargement des indicateurs RH…" icon={<BarChart3 className="h-6 w-6" />} />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-28" />
          ))}
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          <Skeleton className="h-80" />
          <Skeleton className="h-80" />
        </div>
      </div>
    );
  }

  const k = data.kpis;
  const kpiCards = [
    { label: "Effectif actif", val: k.effectif, dec: 0, suffix: "", sub: `${k.lignes} dans l'état`, icon: Users, accent: "from-blue-500/20 to-indigo-500/5", color: "text-blue-700" },
    { label: "Total jours pris", val: k.totalPris, dec: 1, suffix: " j", sub: `Taux ${(k.tauxConsommation * 100).toFixed(1)}%`, icon: Flame, accent: "from-sky-500/20 to-sky-500/5", color: "text-sky-700" },
    { label: "Banque globale", val: k.totalBanque, dec: 1, suffix: " j", sub: `Moy. ${fmtNum(k.moyenneBanque, 1)} j/pers.`, icon: PiggyBank, accent: "from-emerald-500/20 to-teal-500/5", color: "text-emerald-700" },
    { label: `Droit ${data.exercice.annee}`, val: k.totalDroit, dec: 1, suffix: " j", sub: `Reliquat ${fmtNum(k.totalReliquat, 1)} j`, icon: Award, accent: "from-indigo-500/20 to-purple-500/5", color: "text-indigo-700" },
    { label: "Ancienneté moy.", val: k.ancienneteMoyenne, dec: 1, suffix: " ans", sub: `Bonus ${fmtNum(k.totalAncien, 1)} j`, icon: CalendarClock, accent: "from-amber-500/20 to-orange-500/5", color: "text-amber-700" },
    { label: "Soldes négatifs", val: k.soldesNegatifs, dec: 0, suffix: "", sub: k.soldesNegatifs > 0 ? "À surveiller" : "Aucun dépassement", icon: AlertTriangle, accent: k.soldesNegatifs > 0 ? "from-rose-500/25 to-pink-500/5" : "from-slate-500/15 to-transparent", color: k.soldesNegatifs > 0 ? "text-rose-600" : "text-slate-600" },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Analytique Congés — ${data.exercice.annee}`}
        subtitle="Vue temps réel de la consommation, des soldes par service, des fonctions/pilotes et de l'ancienneté"
        icon={<BarChart3 className="h-6 w-6" />}
      />

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6">
        {kpiCards.map((c, i) => {
          const Icon = c.icon;
          return (
            <motion.div
              key={c.label}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05, duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            >
              <Tilt max={5}>
                <Card className={cn("h-full bg-gradient-to-br p-4", c.accent)}>
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">{c.label}</span>
                    <Icon className={cn("h-4 w-4 opacity-80", c.color)} />
                  </div>
                  <div className={cn("mt-2 font-mono text-2xl font-bold tracking-tight", c.color)}>
                    <AnimatedNumber value={c.val} decimals={c.dec} suffix={c.suffix} />
                  </div>
                  <div className="mt-1 text-[11px] text-slate-500">{c.sub}</div>
                </Card>
              </Tilt>
            </motion.div>
          );
        })}
      </div>

      {/* Main Charts Row */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Monthly consumption */}
        <Card className="p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Consommation mensuelle ({data.exercice.annee})</h2>
              <p className="text-xs text-slate-500">Nombre total de jours pris par mois sur l&apos;ensemble de la société</p>
            </div>
            <Badge color="#1f55f0">{fmtNum(k.totalPris, 1)} j au total</Badge>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.parMois} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="moisGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#2f6bff" stopOpacity={0.35} />
                    <stop offset="55%" stopColor="#38bdf8" stopOpacity={0.12} />
                    <stop offset="100%" stopColor="#38bdf8" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="mois" axisLine={false} tickLine={false} />
                <YAxis axisLine={false} tickLine={false} />
                <Tooltip content={<ChartTip />} />
                <Area
                  type="monotone"
                  dataKey="jours"
                  name="Jours pris"
                  stroke="#1f55f0"
                  strokeWidth={2.5}
                  fill="url(#moisGrad)"
                  activeDot={{ r: 6, fill: "#1f55f0", stroke: "#ffffff", strokeWidth: 3 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Fonctions / Pilotes Donut */}
        <Card className="flex flex-col justify-between p-5">
          <div className="mb-2 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Répartition par Fonction / Pilote</h2>
              <p className="text-xs text-slate-500">Effectif par rôle dans l&apos;état de congé</p>
            </div>
            <Briefcase className="h-4 w-4 text-blue-600" />
          </div>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data.parFonction}
                  dataKey="effectif"
                  nameKey="fonction"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={82}
                  paddingAngle={3}
                  stroke="#ffffff"
                  strokeWidth={2}
                >
                  {data.parFonction.map((_, i) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip content={<ChartTip />} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 grid grid-cols-2 gap-1.5 text-[11px]">
            {data.parFonction.map((f, i) => (
              <div key={f.fonction} className="flex items-center justify-between gap-2 rounded-lg bg-blue-950/[0.025] px-2 py-1">
                <span className="flex min-w-0 items-center gap-1.5 truncate text-slate-600">
                  <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: PIE_COLORS[i % PIE_COLORS.length] }} />
                  <span className="truncate">{f.fonction}</span>
                </span>
                <span className="font-mono font-semibold text-slate-900">{f.effectif}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Second Charts Row */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Par service */}
        <Card className="p-5">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-slate-900">Banque & Jours pris par Service</h2>
            <p className="text-xs text-slate-500">Comparaison de la consommation et du solde restant</p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.parService} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="service"
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v: string) => (v.length > 16 ? `${v.slice(0, 15)}…` : v)}
                />
                <YAxis axisLine={false} tickLine={false} />
                <Tooltip content={<ChartTip />} />
                <Bar dataKey="pris" name="Jours pris" fill="#38bdf8" radius={[6, 6, 0, 0]} maxBarSize={28} />
                <Bar dataKey="banque" name="Banque restante" fill="#1f55f0" radius={[6, 6, 0, 0]} maxBarSize={28} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Ancienneté tranches */}
        <Card className="p-5">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-slate-900">Tranches d&apos;ancienneté (Bonus Excel Q)</h2>
            <p className="text-xs text-slate-500">Effectif selon les paliers de la formule ANCIEN (0 / +1.5 / +3 / +4.5 / +6 j)</p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.anciennete} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="tranche" axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} axisLine={false} tickLine={false} />
                <Tooltip content={<ChartTip />} />
                <Bar dataKey="effectif" name="Collaborateurs" radius={[8, 8, 0, 0]} maxBarSize={38}>
                  {data.anciennete.map((_, i) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Leaderboards */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Top Banque */}
        <Card className="p-5">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-emerald-600" />
              <h2 className="text-sm font-semibold text-slate-900">Plus grandes banques de congé</h2>
            </div>
            <span className="text-[11px] text-slate-500">Top 6</span>
          </div>
          <div className="space-y-2">
            {data.topBanque.map((r) => (
              <div
                key={r.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-blue-900/[0.05] bg-blue-950/[0.02] px-3 py-2 transition hover:border-emerald-400/30 hover:bg-emerald-500/[0.06]"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <Avatar name={r.nomPrenom} size={30} />
                  <div className="min-w-0">
                    <div className="truncate text-xs font-medium text-slate-900">{r.nomPrenom}</div>
                    <div className="truncate text-[10px] text-slate-500">
                      {r.fonction ?? "—"} · {r.service ?? "—"}
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-mono text-sm font-bold text-emerald-600">{fmtNum(r.banque, 1)} j</div>
                  <div className="font-mono text-[10px] text-slate-500">{fmtNum(r.pris, 1)} j pris</div>
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* Low / Negative Banque */}
        <Card className="p-5">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <TrendingDown className="h-4 w-4 text-rose-600" />
              <h2 className="text-sm font-semibold text-slate-900">Soldes les plus faibles / Alertes</h2>
            </div>
            <span className="text-[11px] text-slate-500">Suivi RH</span>
          </div>
          <div className="space-y-2">
            {data.soldesFaibles.map((r) => {
              const neg = (r.banque ?? 0) < 0;
              return (
                <div
                  key={r.id}
                  className={cn(
                    "flex items-center justify-between gap-3 rounded-xl border px-3 py-2 transition",
                    neg
                      ? "border-rose-500/25 bg-rose-500/[0.07]"
                      : "border-blue-900/[0.05] bg-blue-950/[0.02] hover:border-amber-400/30",
                  )}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <Avatar name={r.nomPrenom} size={30} />
                    <div className="min-w-0">
                      <div className="truncate text-xs font-medium text-slate-900">{r.nomPrenom}</div>
                      <div className="truncate text-[10px] text-slate-500">
                        {r.fonction ?? "—"} · {r.service ?? "—"}
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className={cn("font-mono text-sm font-bold", neg ? "text-rose-600" : "text-amber-600")}>
                      {fmtNum(r.banque, 1)} j
                    </div>
                    <div className="font-mono text-[10px] text-slate-500">{fmtNum(r.pris, 1)} j pris</div>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>
    </div>
  );
}
