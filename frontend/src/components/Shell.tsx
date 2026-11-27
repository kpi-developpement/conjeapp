"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  BarChart3,
  CalendarDays,
  ChevronDown,
  Command,
  Download,
  FileSpreadsheet,
  Search,
  Settings,
  Sparkles,
  Upload,
  UploadCloud,
  Users,
  Wifi,
  WifiOff,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import React, { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import { cn, normalize } from "@/lib/utils";
import { ExcelImportModal } from "./ExcelImportModal";
import { PilotImportModal } from "./PilotImportModal";
import { useStore } from "./store";
import { Avatar, Badge, Button, Modal } from "./ui";

const NAV = [
  { href: "/", label: "État de congé", icon: FileSpreadsheet, hint: "Tableur intelligent" },
  { href: "/dashboard", label: "Analytique", icon: BarChart3, hint: "KPIs & graphiques" },
  { href: "/personnel", label: "Personnel", icon: Users, hint: "Collaborateurs" },
  { href: "/parametres", label: "Paramètres", icon: Settings, hint: "Exercices & listes" },
];

export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const { exercices, exercice, setExerciceId, employees, online, bump } = useStore();
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQ, setCmdQ] = useState("");
  const [exOpen, setExOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [pilotOpen, setPilotOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const cmdEmployees = useMemo(() => {
    const q = normalize(cmdQ.trim());
    if (!q) return employees.slice(0, 6);
    return employees
      .filter((e) =>
        normalize(`${e.matricule} ${e.nomPrenom} ${e.fonction ?? ""} ${e.departement ?? ""}`).includes(q),
      )
      .slice(0, 8);
  }, [employees, cmdQ]);

  return (
    <div className="relative flex min-h-screen flex-col">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-50 border-b border-blue-900/[0.07] bg-white/75 shadow-[0_6px_24px_-18px_rgba(11,31,92,0.35)] backdrop-blur-xl">
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-blue-500/50 to-transparent" />
        <div className="mx-auto flex h-16 max-w-[1800px] items-center justify-between gap-4 px-4 sm:px-6">
          {/* Brand */}
          <Link href="/" className="group flex items-center gap-3">
            <div className="relative grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-blue-500 to-blue-700 text-white shadow-[0_8px_20px_-8px_rgba(31,85,240,0.9),inset_0_1px_0_rgba(255,255,255,0.35)] transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6">
              <Sparkles className="h-4 w-4" />
            </div>
            <div className="hidden sm:block">
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold tracking-[0.18em] text-slate-900">KYNTUS</span>
                <span className="rounded-md bg-blue-600 px-1.5 py-0.5 text-[10px] font-semibold tracking-wider text-white">
                  CONGÉS
                </span>
              </div>
              <p className="text-[11px] text-slate-500">Network Morocco Branch</p>
            </div>
          </Link>

          {/* Navigation pills */}
          <nav className="flex items-center gap-1 rounded-2xl border border-blue-900/[0.08] bg-white/80 p-1 shadow-[0_1px_2px_rgba(11,31,92,0.05)]">
            {NAV.map((item) => {
              const active = path === item.href;
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "relative flex items-center gap-2 rounded-xl px-3 py-1.5 text-xs font-medium transition-colors sm:px-3.5 sm:text-sm",
                    active ? "text-white" : "text-slate-500 hover:bg-blue-50 hover:text-blue-700",
                  )}
                >
                  {active && (
                    <motion.div
                      layoutId="nav-pill"
                      className="absolute inset-0 rounded-xl bg-gradient-to-br from-blue-500 to-blue-700 shadow-[0_6px_18px_-6px_rgba(31,85,240,0.85),inset_0_1px_0_rgba(255,255,255,0.3)]"
                      transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    />
                  )}
                  <Icon className="relative h-4 w-4" />
                  <span className="relative hidden md:inline">{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Right tools */}
          <div className="flex items-center gap-2">
            {/* Search / Command palette trigger */}
            <button
              onClick={() => setCmdOpen(true)}
              className="hidden items-center gap-2 rounded-xl border border-blue-900/[0.09] bg-white px-3 py-1.5 text-xs text-slate-500 shadow-[0_1px_2px_rgba(11,31,92,0.05)] transition hover:border-blue-400/60 hover:text-blue-700 2xl:flex"
            >
              <Search className="h-3.5 w-3.5 text-blue-600" />
              <span>Recherche rapide…</span>
              <kbd className="ml-2 flex items-center gap-0.5 rounded-md border border-blue-900/10 bg-blue-950/[0.04] px-1.5 py-0.5 text-[10px] text-slate-500">
                <Command className="h-2.5 w-2.5" />K
              </kbd>
            </button>

            {/* Exercice selector */}
            {exercice && (
              <div className="relative">
                <button
                  onClick={() => setExOpen((o) => !o)}
                  className="flex items-center gap-2 rounded-xl border border-blue-900/[0.09] bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 shadow-[0_1px_2px_rgba(11,31,92,0.05)] transition hover:border-blue-400/60 hover:text-blue-700"
                >
                  <CalendarDays className="h-3.5 w-3.5 text-blue-600" />
                  <span>{exercice.annee}</span>
                  <ChevronDown className={cn("h-3.5 w-3.5 text-slate-500 transition-transform", exOpen && "rotate-180")} />
                </button>
                <AnimatePresence>
                  {exOpen && (
                    <>
                      <div className="fixed inset-0 z-40" onClick={() => setExOpen(false)} />
                      <motion.div
                        initial={{ opacity: 0, y: -6, scale: 0.96 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -6, scale: 0.96 }}
                        className="glass-strong absolute right-0 z-50 mt-2 w-48 overflow-hidden rounded-2xl p-1.5"
                      >
                        {exercices.map((x) => (
                          <button
                            key={x.id}
                            onClick={() => {
                              setExerciceId(x.id);
                              setExOpen(false);
                              bump();
                            }}
                            className={cn(
                              "flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs transition",
                              x.id === exercice.id
                                ? "bg-blue-600 font-semibold text-white"
                                : "text-slate-600 hover:bg-blue-50 hover:text-blue-700",
                            )}
                          >
                            <span>Exercice {x.annee}</span>
                            {x.actif && <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />}
                          </button>
                        ))}
                      </motion.div>
                    </>
                  )}
                </AnimatePresence>
              </div>
            )}

            {/* Import / Export Excel */}
            <Button
              variant="subtle"
              size="sm"
              onClick={() => setImportOpen(true)}
              title="Importer l'état de congé (format Excel d'origine)"
              className="hidden sm:inline-flex"
            >
              <Upload className="h-3.5 w-3.5" />
              <span className="hidden xl:inline">État Excel</span>
            </Button>
            <Button size="sm" onClick={() => setPilotOpen(true)} title="Injecter un fichier de pilotes (.xlsx, .xls, .csv)">
              <UploadCloud className="h-3.5 w-3.5" />
              <span className="hidden lg:inline">Injecter pilotes</span>
            </Button>
            <a
              href={api.exportUrl(exercice?.id)}
              className="hidden sm:inline-flex"
              title="Exporter au format Excel avec formules"
            >
              <Button variant="outline" size="sm" type="button">
                <Download className="h-3.5 w-3.5 text-blue-600" />
                <span className="hidden xl:inline">Exporter</span>
              </Button>
            </a>

            {/* Status indicator */}
            <div
              title={online ? "Backend Spring Boot connecté" : "Backend hors ligne"}
              className={cn(
                "grid h-8 w-8 place-items-center rounded-xl border text-xs",
                online
                  ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-600"
                  : "border-rose-500/30 bg-rose-500/10 text-rose-600",
              )}
            >
              {online ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-[1800px] flex-1 px-4 py-6 sm:px-6">
        <motion.div key={path} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}>
          {children}
        </motion.div>
      </main>

      {/* Excel Import Modal */}
      <ExcelImportModal open={importOpen} onClose={() => setImportOpen(false)} />
      <PilotImportModal open={pilotOpen} onClose={() => setPilotOpen(false)} />

      {/* Command Palette */}
      <Modal
        open={cmdOpen}
        onClose={() => {
          setCmdOpen(false);
          setCmdQ("");
        }}
        title="Palette rapide"
        subtitle="Naviguer ou rechercher un collaborateur, un pilote ou un service"
        width={540}
        icon={<Command className="h-5 w-5" />}
      >
        <div className="relative mb-4">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-blue-600" />
          <input
            autoFocus
            value={cmdQ}
            onChange={(e) => setCmdQ(e.target.value)}
            placeholder="Nom, matricule, Pilote CA, service…"
            className="input pl-10"
          />
        </div>

        <div className="mb-3">
          <p className="label">Navigation</p>
          <div className="grid grid-cols-2 gap-2">
            {NAV.map((n) => {
              const Icon = n.icon;
              return (
                <button
                  key={n.href}
                  onClick={() => {
                    router.push(n.href);
                    setCmdOpen(false);
                    setCmdQ("");
                  }}
                  className="flex items-center gap-2.5 rounded-xl border border-blue-900/[0.06] bg-blue-950/[0.025] px-3 py-2 text-left transition hover:border-blue-400/40 hover:bg-blue-500/10"
                >
                  <Icon className="h-4 w-4 text-blue-600" />
                  <div>
                    <div className="text-xs font-medium text-slate-900">{n.label}</div>
                    <div className="text-[10px] text-slate-500">{n.hint}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <p className="label">Collaborateurs ({cmdEmployees.length})</p>
          <div className="max-h-60 space-y-1 overflow-y-auto">
            {cmdEmployees.map((emp) => (
              <button
                key={emp.id}
                onClick={() => {
                  router.push(`/personnel?q=${encodeURIComponent(emp.matricule)}`);
                  setCmdOpen(false);
                  setCmdQ("");
                }}
                className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition hover:bg-blue-950/[0.06]"
              >
                <Avatar name={emp.nomPrenom} size={30} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[11px] text-blue-600">{emp.matricule}</span>
                    <span className="truncate text-xs font-medium text-slate-900">{emp.nomPrenom}</span>
                  </div>
                  <div className="truncate text-[11px] text-slate-500">{emp.departement ?? "Sans service"}</div>
                </div>
                {emp.fonction && <Badge color={emp.departementCouleur}>{emp.fonction}</Badge>}
              </button>
            ))}
            {cmdEmployees.length === 0 && (
              <p className="py-6 text-center text-xs text-slate-500">Aucun collaborateur trouvé</p>
            )}
          </div>
        </div>
      </Modal>
    </div>
  );
}
