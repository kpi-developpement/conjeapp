"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowUpDown,
  Calculator,
  Calendar,
  Check,
  ChevronDown,
  Columns3,
  Download,
  FileSpreadsheet,
  Filter,
  Info,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Upload,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { api, toInput } from "@/lib/api";
import { compute, FORMULAS } from "@/lib/calc";
import type { CongeRow, Employee, Ref } from "@/lib/types";
import { cn, fmtDate, fmtNum, MOIS, normalize } from "@/lib/utils";
import { Combobox, Highlight } from "./Combobox";
import { DatePicker } from "./DatePicker";
import { ExcelImportModal } from "./ExcelImportModal";
import { useStore } from "./store";
import { AnimatedNumber, Avatar, Badge, Button, Card, Modal, PageHeader, Skeleton, Tip } from "./ui";

type SortKey = "matricule" | "nom" | "service" | "fonction" | "droit" | "reliquat" | "pris" | "banque";

/* ---------------------------------------------------------- Inline Month Cell */

function MonthCell({
  value,
  onCommit,
}: {
  value: number;
  onCommit: (next: number) => Promise<void>;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(String(value));
  const [flash, setFlash] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!editing) setDraft(String(value));
  }, [value, editing]);

  const start = () => {
    setDraft(value === 0 ? "" : String(value));
    setEditing(true);
    setTimeout(() => inputRef.current?.select(), 10);
  };

  const commit = async () => {
    setEditing(false);
    const cleaned = draft.trim().replace(",", ".");
    const num = cleaned === "" ? 0 : Number(cleaned);
    if (Number.isNaN(num) || num < 0 || num > 31) {
      toast.error("Valeur entre 0 et 31 jours");
      setDraft(String(value));
      return;
    }
    if (num === value) return;
    await onCommit(num);
    setFlash(true);
    setTimeout(() => setFlash(false), 700);
  };

  const heat =
    value <= 0
      ? "text-slate-400 hover:bg-blue-950/[0.04] hover:text-slate-600"
      : value <= 2
        ? "bg-blue-500/15 text-blue-700 ring-1 ring-inset ring-blue-400/20"
        : value <= 5
          ? "bg-sky-500/20 text-sky-700 ring-1 ring-inset ring-sky-400/30 font-semibold"
          : "bg-amber-500/25 text-amber-700 ring-1 ring-inset ring-amber-400/35 font-semibold";

  if (editing) {
    return (
      <input
        ref={inputRef}
        type="number"
        step="0.5"
        min={0}
        max={31}
        autoFocus
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            commit();
          } else if (e.key === "Escape") {
            setEditing(false);
            setDraft(String(value));
          }
        }}
        className="h-8 w-14 rounded-lg border border-blue-400 bg-white px-1.5 text-center font-mono text-xs text-slate-900 outline-none ring-4 ring-blue-500/20"
      />
    );
  }

  return (
    <button
      type="button"
      onClick={start}
      className={cn(
        "relative grid h-8 w-12 place-items-center rounded-lg font-mono text-xs transition-all duration-200 hover:scale-105 active:scale-95",
        heat,
        flash && "ring-2 ring-emerald-400/80 bg-emerald-500/20 text-emerald-700",
      )}
      title="Cliquer pour modifier les jours pris"
    >
      {value === 0 ? "·" : fmtNum(value, 1)}
    </button>
  );
}

/* ---------------------------------------------------------- Inline Text Cell */

function TextCell({
  value,
  onCommit,
  className,
  uppercase = false,
  mono = false,
  title = "Cliquer pour modifier",
}: {
  value: string;
  onCommit: (next: string) => Promise<void>;
  className?: string;
  uppercase?: boolean;
  mono?: boolean;
  title?: string;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const [flash, setFlash] = useState(false);

  useEffect(() => {
    if (!editing) setDraft(value);
  }, [value, editing]);

  const commit = async () => {
    setEditing(false);
    const cleaned = uppercase ? draft.trim().toUpperCase() : draft.trim();
    if (!cleaned || cleaned === value) {
      setDraft(value);
      return;
    }
    await onCommit(cleaned);
    setFlash(true);
    setTimeout(() => setFlash(false), 700);
  };

  if (editing) {
    return (
      <input
        autoFocus
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") { e.preventDefault(); commit(); }
          if (e.key === "Escape") { setEditing(false); setDraft(value); }
        }}
        className={cn(
          "h-8 w-full min-w-[74px] rounded-lg border border-sky-400 bg-white px-2 text-xs text-slate-900 outline-none ring-4 ring-sky-400/20",
          mono && "font-mono",
          uppercase && "uppercase",
        )}
      />
    );
  }

  return (
    <button
      type="button"
      onClick={() => setEditing(true)}
      title={title}
      className={cn(
        "group/cell inline-flex items-center gap-1 rounded-lg px-2 py-1 text-left transition-all duration-200 hover:bg-blue-950/[0.1] hover:text-slate-900 active:scale-95",
        mono && "font-mono",
        flash && "bg-emerald-400/25 text-emerald-700 ring-2 ring-emerald-400/70",
        className,
      )}
    >
      <span className="truncate">{value}</span>
      <Pencil className="h-2.5 w-2.5 shrink-0 opacity-0 transition-opacity group-hover/cell:opacity-70" />
    </button>
  );
}

/* ---------------------------------------------------------- Inline Date Cell */

function DateCell({
  value,
  onCommit,
  subtle = false,
}: {
  value: string | null;
  onCommit: (iso: string | null) => Promise<void>;
  subtle?: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [flash, setFlash] = useState(false);

  if (editing) {
    return (
      <DatePicker
        size="sm"
        autoOpen
        value={value}
        className="w-[132px]"
        onDone={() => setEditing(false)}
        onChange={async (v) => {
          setEditing(false);
          if (v !== value) {
            await onCommit(v);
            setFlash(true);
            setTimeout(() => setFlash(false), 700);
          }
        }}
      />
    );
  }

  return (
    <button
      type="button"
      onClick={() => setEditing(true)}
      className={cn(
        "rounded-lg px-2 py-1 font-mono text-xs transition-all duration-200 hover:bg-blue-950/[0.1] hover:text-slate-900 active:scale-95",
        subtle ? "text-slate-600/80" : "text-slate-800",
        flash && "bg-emerald-400/25 text-emerald-700 ring-2 ring-emerald-400/70",
      )}
      title="Cliquer pour modifier la date"
    >
      {fmtDate(value)}
    </button>
  );
}

/* ---------------------------------------------------------- Formula Header */

function FormulaTh({
  label,
  formula,
  accent,
  className,
}: {
  label: string;
  formula: string;
  accent?: string;
  className?: string;
}) {
  return (
    <th className={cn("whitespace-nowrap px-2.5 py-3 text-center text-[10px] font-semibold uppercase tracking-wider", className)}>
      <Tip
        content={
          <div className="space-y-1">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-blue-600">Formule Excel</div>
            <code className="block rounded bg-blue-950/[0.04] px-2 py-1 font-mono text-[11px] text-sky-700">{formula}</code>
          </div>
        }
      >
        <span className={cn("inline-flex cursor-help items-center gap-1 border-b border-dashed border-blue-900/20 pb-0.5", accent)}>
          {label}
          <Calculator className="h-2.5 w-2.5 opacity-60" />
        </span>
      </Tip>
    </th>
  );
}

/* ---------------------------------------------------------- Main Table View */

export function CongeTable() {
  const {
    exercice,
    employees,
    departements,
    fonctions,
    reloadEmployees,
    reloadRefs,
    reloadExercices,
    bump,
    version,
    loading: storeLoading,
  } = useStore();

  const [rows, setRows] = useState<CongeRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [fullExcel, setFullExcel] = useState(true);

  // Filters
  const [search, setSearch] = useState("");
  const [filterService, setFilterService] = useState<number | null>(null);
  const [filterFonction, setFilterFonction] = useState<number | null>(null);
  const [filterMonth, setFilterMonth] = useState<number | null>(null);
  const [filterAncien, setFilterAncien] = useState<"all" | "lt5" | "5to10" | "11plus">("all");
  const [balanceFilter, setBalanceFilter] = useState<"all" | "positive" | "low" | "negative" | "high">("all");
  const [sort, setSort] = useState<{ key: SortKey; dir: "asc" | "desc" }>({ key: "matricule", dir: "asc" });
  const [renamingId, setRenamingId] = useState<number | null>(null);

  // Modals
  const [addOpen, setAddOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [droppedFile, setDroppedFile] = useState<File | null>(null);
  const [pageDrag, setPageDrag] = useState(false);
  const [inspectRow, setInspectRow] = useState<CongeRow | null>(null);
  const [busyAll, setBusyAll] = useState(false);

  const load = useCallback(async () => {
    if (!exercice) return;
    setLoading(true);
    try {
      setRows(await api.conges(exercice.id));
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [exercice]);

  useEffect(() => {
    load();
  }, [load, version]);

  // Recalcul local immédiat pour UX instantanée
  const recomputeRow = useCallback(
    (row: CongeRow, mois: number[], emp: Employee = row.employee): CongeRow => ({
      ...row,
      employee: emp,
      mois,
      calc: compute({
        dateAnciennete: emp.dateAnciennete,
        dateEmbauche: emp.dateEmbauche,
        dateReference: exercice?.dateReference ?? null,
        dateExercice: exercice?.dateExercice ?? null,
        mois,
      }),
    }),
    [exercice],
  );

  // Patch a single month cell
  const onPatchMois = async (row: CongeRow, monthIdx: number, value: number) => {
    const nextMois = [...row.mois];
    nextMois[monthIdx] = value;
    const optimistic = recomputeRow(row, nextMois);
    setRows((prev) => prev.map((r) => (r.id === row.id ? optimistic : r)));
    try {
      const saved = await api.patchMois(row.id, monthIdx, value);
      setRows((prev) => prev.map((r) => (r.id === row.id ? saved : r)));
    } catch (e) {
      toast.error((e as Error).message);
      setRows((prev) => prev.map((r) => (r.id === row.id ? row : r)));
    }
  };

  // Update employee fields directly from smart table cells (Service, Fonction, Dates)
  const onUpdateEmployee = async (row: CongeRow, patch: Parameters<typeof toInput>[1]) => {
    try {
      const updatedEmp = await api.updateEmployee(row.employee.id, toInput(row.employee, patch));
      await Promise.all([reloadEmployees(), reloadRefs()]);
      // Recalculate locally + refresh from server
      setRows((prev) =>
        prev.map((r) => (r.employee.id === updatedEmp.id ? recomputeRow(r, r.mois, updatedEmp) : r)),
      );
      toast.success(`${updatedEmp.nomPrenom} mis à jour`);
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  // Update exercice dates (G, H, I) directly from any row in the table
  const onUpdateExerciceDate = async (field: "dateCloture" | "dateReference" | "dateExercice", val: string | null) => {
    if (!exercice || !val) return;
    try {
      await api.updateExercice(exercice.id, { [field]: val });
      await reloadExercices();
      bump();
      toast.success("Date d'exercice mise à jour — formules recalculées");
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  // Swap employee on a row
  const onSwapEmployee = async (row: CongeRow, emp: Employee) => {
    if (emp.id === row.employee.id) return;
    try {
      const saved = await api.updateConge(row.id, { employeeId: emp.id });
      setRows((prev) => prev.map((r) => (r.id === row.id ? saved : r)));
      toast.success(`Ligne assignée à ${emp.nomPrenom}`);
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  // Add new row
  const onAddRow = async (emp: Employee) => {
    if (!exercice) return;
    try {
      const created = await api.addConge(emp.id, exercice.id);
      setRows((prev) => [...prev, created]);
      setAddOpen(false);
      toast.success(`${emp.nomPrenom} ajouté à l'état ${exercice.annee}`);
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const onAddAll = async () => {
    if (!exercice) return;
    setBusyAll(true);
    try {
      const res = await api.addAllConges(exercice.id);
      if (res.ajoutes === 0) toast.info("Tous les collaborateurs actifs sont déjà présents");
      else toast.success(`${res.ajoutes} collaborateur(s) ajouté(s)`);
      await load();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusyAll(false);
    }
  };

  const onDeleteRow = async (row: CongeRow) => {
    try {
      await api.deleteConge(row.id);
      setRows((prev) => prev.filter((r) => r.id !== row.id));
      toast.success(`${row.employee.nomPrenom} retiré de l'état`);
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const existingEmployeeIds = useMemo(() => new Set(rows.map((r) => r.employee.id)), [rows]);
  const availableEmployees = useMemo(
    () => employees.filter((e) => e.actif && !existingEmployeeIds.has(e.id)),
    [employees, existingEmployeeIds],
  );

  // Filtered & sorted rows
  const visible = useMemo(() => {
    const q = normalize(search.trim());
    let list = rows.filter((r) => {
      if (filterService && r.employee.departementId !== filterService) return false;
      if (filterFonction && r.employee.fonctionId !== filterFonction) return false;
      if (filterMonth !== null && (r.mois[filterMonth] ?? 0) <= 0) return false;
      if (filterAncien !== "all") {
        const l = r.calc.ancienDec ?? 0;
        if (filterAncien === "lt5" && l >= 5) return false;
        if (filterAncien === "5to10" && (l < 5 || l >= 11)) return false;
        if (filterAncien === "11plus" && l < 11) return false;
      }
      const b = r.calc.banque ?? 0;
      if (balanceFilter === "positive" && b <= 0) return false;
      if (balanceFilter === "low" && (b < 0 || b >= 5)) return false;
      if (balanceFilter === "negative" && b >= 0) return false;
      if (balanceFilter === "high" && b <= 20) return false;
      if (!q) return true;
      const hay = normalize(
        `${r.employee.matricule} ${r.employee.nomPrenom} ${r.employee.departement ?? ""} ${r.employee.fonction ?? ""}`,
      );
      return q.split(/\s+/).every((t) => hay.includes(t));
    });

    const dir = sort.dir === "asc" ? 1 : -1;
    list = [...list].sort((a, b) => {
      const cmp = (x: string | number, y: string | number) => (x < y ? -1 : x > y ? 1 : 0) * dir;
      switch (sort.key) {
        case "matricule": return cmp(a.employee.matricule, b.employee.matricule);
        case "nom": return cmp(a.employee.nomPrenom, b.employee.nomPrenom);
        case "service": return cmp(a.employee.departement ?? "", b.employee.departement ?? "");
        case "fonction": return cmp(a.employee.fonction ?? "", b.employee.fonction ?? "");
        case "droit": return cmp(a.calc.droit ?? -999, b.calc.droit ?? -999);
        case "reliquat": return cmp(a.calc.reliquat ?? -999, b.calc.reliquat ?? -999);
        case "pris": return cmp(a.calc.totalPris, b.calc.totalPris);
        case "banque": return cmp(a.calc.banque ?? -999, b.calc.banque ?? -999);
      }
    });
    return list;
  }, [rows, search, filterService, filterFonction, filterMonth, filterAncien, balanceFilter, sort]);

  // Totals
  const totals = useMemo(() => {
    const mois = Array(12).fill(0);
    let droit = 0, ancien = 0, reliquat = 0, pris = 0, banque = 0, negatifs = 0;
    for (const r of visible) {
      droit += r.calc.droit ?? 0;
      ancien += r.calc.ancien ?? 0;
      reliquat += r.calc.reliquat ?? 0;
      pris += r.calc.totalPris;
      banque += r.calc.banque ?? 0;
      if ((r.calc.banque ?? 0) < 0) negatifs++;
      for (let i = 0; i < 12; i++) mois[i] += r.mois[i] ?? 0;
    }
    return { mois, droit, ancien, reliquat, pris, banque, negatifs };
  }, [visible]);

  const toggleSort = (key: SortKey) =>
    setSort((s) => (s.key === key ? { key, dir: s.dir === "asc" ? "desc" : "asc" } : { key, dir: "asc" }));

  const annee = exercice?.annee ?? 2026;
  const anneePrev = annee - 1;
  const hasFilters = !!search || !!filterService || !!filterFonction || filterMonth !== null || filterAncien !== "all" || balanceFilter !== "all";

  return (
    <div
      className="relative space-y-5"
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes("Files")) {
          e.preventDefault();
          setPageDrag(true);
        }
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) setPageDrag(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setPageDrag(false);
        const f = e.dataTransfer.files?.[0];
        if (f && /\.(xlsx|xls)$/i.test(f.name)) {
          setDroppedFile(f);
          setImportOpen(true);
        } else if (f) {
          toast.error("Déposez un fichier Excel (.xlsx ou .xls)");
        }
      }}
    >
      {/* Full-page drag overlay */}
      <AnimatePresence>
        {pageDrag && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onDragLeave={() => setPageDrag(false)}
            className="fixed inset-0 z-[70] grid place-items-center bg-white backdrop-blur-md"
          >
            <div className="beam-border glass-strong flex flex-col items-center gap-3 rounded-3xl px-12 py-10 text-center">
              <Upload className="h-10 w-10 animate-bounce text-sky-600" />
              <p className="text-lg font-semibold text-slate-900">Déposez votre fichier Excel (.xlsx)</p>
              <p className="text-xs text-slate-500">Remplissage automatique de toutes les colonnes et formules</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <PageHeader
        title={`ÉTAT DE CONGÉ — ${annee}`}
        subtitle="KYNTUS NETWORK MOROCCO BRANCH · Cellules intelligentes, formules Excel temps réel"
        icon={<FileSpreadsheet className="h-6 w-6" />}
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setFullExcel((v) => !v)}
              title="Afficher ou masquer les colonnes intermédiaires Excel (G à O)"
            >
              <Columns3 className="h-3.5 w-3.5 text-sky-600" />
              {fullExcel ? "31 colonnes (Excel)" : "Vue essentielle"}
            </Button>
            <Button
              variant="subtle"
              size="sm"
              onClick={() => {
                setDroppedFile(null);
                setImportOpen(true);
              }}
              className="border-sky-400/35 bg-gradient-to-r from-sky-500/15 to-blue-500/15 text-sky-700 hover:from-sky-500/25 hover:to-blue-500/25"
            >
              <Upload className="h-3.5 w-3.5 text-sky-600" />
              Importer Excel
            </Button>
            {availableEmployees.length > 0 && (
              <Button variant="outline" size="sm" loading={busyAll} onClick={onAddAll}>
                <Users className="h-3.5 w-3.5" />
                Tout ajouter ({availableEmployees.length})
              </Button>
            )}
            <Button size="sm" onClick={() => setAddOpen(true)} className="glow-btn">
              <UserPlus className="h-3.5 w-3.5" />
              Ajouter une ligne
            </Button>
          </>
        }
      />

      {/* Quick KPI Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: "Lignes affichées", val: visible.length, dec: 0, suffix: ` / ${rows.length}`, accent: "from-blue-500/20 to-indigo-500/5", text: "text-blue-700" },
          { label: "Jours consommés", val: totals.pris, dec: 1, suffix: " j", accent: "from-sky-500/20 to-blue-500/5", text: "text-sky-700" },
          { label: "Banque totale", val: totals.banque, dec: 1, suffix: " j", accent: "from-emerald-500/20 to-teal-500/5", text: "text-emerald-700" },
          { label: "Soldes négatifs", val: totals.negatifs, dec: 0, suffix: "", accent: totals.negatifs > 0 ? "from-rose-500/25 to-pink-500/5" : "from-slate-500/15 to-transparent", text: totals.negatifs > 0 ? "text-rose-600" : "text-slate-600" },
        ].map((k, i) => (
          <motion.div
            key={k.label}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05, duration: 0.4 }}
          >
            <Card className={cn("bg-gradient-to-br p-4", k.accent)}>
              <div className="text-[11px] font-medium uppercase tracking-wider text-slate-500">{k.label}</div>
              <div className={cn("mt-1 font-mono text-2xl font-semibold tracking-tight", k.text)}>
                <AnimatedNumber value={k.val} decimals={k.dec} suffix={k.suffix} />
              </div>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Smart Filter Toolbar */}
      <Card className="p-3" spotlight={false}>
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Search */}
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-blue-600/70" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher nom, matricule, Pilote CA, service…"
              className="input h-9 pl-9 pr-8 text-xs"
            />
            {search && (
              <button
                onClick={() => setSearch("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-500 hover:text-slate-900"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Smart Filter: Service */}
          <div className="w-56">
            <Combobox<Ref>
              items={departements}
              value={filterService}
              getKey={(d) => d.id}
              getLabel={(d) => d.nom}
              placeholder="Filtrer par Service…"
              searchPlaceholder="Chercher un service…"
              onSelect={(d) => setFilterService((cur) => (cur === d.id ? null : d.id))}
              renderItem={(d, { query }) => (
                <div className="flex w-full items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: d.couleur ?? "#2f6bff" }} />
                    <span className="truncate text-xs"><Highlight text={d.nom} query={query} /></span>
                  </div>
                  <span className="font-mono text-[10px] text-slate-500">{d.usage}</span>
                </div>
              )}
              trigger={({ open, selected }) => (
                <button
                  type="button"
                  className={cn(
                    "flex h-9 w-full items-center justify-between gap-2 rounded-xl border px-3 text-xs transition",
                    selected
                      ? "border-blue-400/50 bg-blue-500/15 text-slate-900"
                      : "border-blue-900/10 bg-blue-950/[0.03] text-slate-600 hover:border-blue-900/20",
                    open && "ring-2 ring-blue-500/30",
                  )}
                >
                  <span className="flex min-w-0 items-center gap-1.5 truncate">
                    <Filter className="h-3.5 w-3.5 shrink-0 text-blue-600" />
                    <span className="truncate">{selected ? selected.nom : "Tous les services"}</span>
                  </span>
                  <ChevronDown className={cn("h-3.5 w-3.5 shrink-0 text-slate-500 transition", open && "rotate-180")} />
                </button>
              )}
            />
          </div>

          {/* Smart Filter: Fonction (e.g. Pilote CA) */}
          <div className="w-52">
            <Combobox<Ref>
              items={fonctions}
              value={filterFonction}
              getKey={(f) => f.id}
              getLabel={(f) => f.nom}
              placeholder="Filtrer par Fonction…"
              searchPlaceholder="Ex : Pilote CA, Superviseur…"
              onSelect={(f) => setFilterFonction((cur) => (cur === f.id ? null : f.id))}
              renderItem={(f, { query }) => (
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="truncate text-xs"><Highlight text={f.nom} query={query} /></span>
                  <span className="rounded-md bg-blue-950/[0.06] px-1.5 py-0.5 font-mono text-[10px] text-slate-500">{f.usage}</span>
                </div>
              )}
              trigger={({ open, selected }) => (
                <button
                  type="button"
                  className={cn(
                    "flex h-9 w-full items-center justify-between gap-2 rounded-xl border px-3 text-xs transition",
                    selected
                      ? "border-sky-400/50 bg-sky-500/15 text-slate-900"
                      : "border-blue-900/10 bg-blue-950/[0.03] text-slate-600 hover:border-blue-900/20",
                    open && "ring-2 ring-sky-500/30",
                  )}
                >
                  <span className="flex min-w-0 items-center gap-1.5 truncate">
                    <Sparkles className="h-3.5 w-3.5 shrink-0 text-sky-600" />
                    <span className="truncate">{selected ? selected.nom : "Toutes fonctions / Pilotes"}</span>
                  </span>
                  <ChevronDown className={cn("h-3.5 w-3.5 shrink-0 text-slate-500 transition", open && "rotate-180")} />
                </button>
              )}
            />
          </div>

          {/* Smart Filter: Mois actif */}
          <div className="relative">
            <select
              value={filterMonth === null ? "" : String(filterMonth)}
              onChange={(e) => setFilterMonth(e.target.value === "" ? null : Number(e.target.value))}
              className={cn(
                "h-9 cursor-pointer appearance-none rounded-xl border px-3 pr-7 text-xs outline-none transition",
                filterMonth !== null
                  ? "border-indigo-400/60 bg-indigo-500/20 text-slate-900"
                  : "border-blue-900/15 bg-blue-950/[0.06] text-slate-700 hover:border-blue-900/25",
              )}
              title="Filtrer les collaborateurs ayant pris congé ce mois"
            >
              <option value="" className="bg-white">Mois (tous)</option>
              {MOIS.map((m, i) => (
                <option key={m} value={i} className="bg-white">
                  Congé en {m}
                </option>
              ))}
            </select>
            <Calendar className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-indigo-600" />
          </div>

          {/* Smart Filter: Ancienneté */}
          <select
            value={filterAncien}
            onChange={(e) => setFilterAncien(e.target.value as typeof filterAncien)}
            className={cn(
              "h-9 cursor-pointer rounded-xl border px-2.5 text-xs outline-none transition",
              filterAncien !== "all"
                ? "border-amber-400/60 bg-amber-500/20 text-slate-900"
                : "border-blue-900/15 bg-blue-950/[0.06] text-slate-700 hover:border-blue-900/25",
            )}
          >
            <option value="all" className="bg-white">Ancienneté (toutes)</option>
            <option value="lt5" className="bg-white">&lt; 5 ans (0 j)</option>
            <option value="5to10" className="bg-white">5 – 10 ans (+1.5 j)</option>
            <option value="11plus" className="bg-white">11 ans + (+3 j+)</option>
          </select>

          {/* Animated Balance quick chips */}
          <div className="flex items-center gap-0.5 rounded-xl border border-blue-900/15 bg-blue-950/[0.05] p-0.5">
            {(
              [
                ["all", "Tous"],
                ["positive", "Positif"],
                ["low", "< 5j"],
                ["negative", "Négatif"],
                ["high", "> 20j"],
              ] as const
            ).map(([k, lbl]) => {
              const active = balanceFilter === k;
              return (
                <button
                  key={k}
                  onClick={() => setBalanceFilter(k)}
                  className={cn(
                    "relative rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors",
                    active ? "text-slate-900" : "text-slate-600 hover:text-slate-900",
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="balance-pill"
                      transition={{ type: "spring", stiffness: 450, damping: 32 }}
                      className="absolute inset-0 rounded-lg bg-gradient-to-r from-blue-500/60 to-sky-500/50 ring-1 ring-blue-900/25"
                    />
                  )}
                  <span className="relative">{lbl}</span>
                </button>
              );
            })}
          </div>

          {hasFilters && (
            <motion.button
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              onClick={() => {
                setSearch("");
                setFilterService(null);
                setFilterFonction(null);
                setFilterMonth(null);
                setFilterAncien("all");
                setBalanceFilter("all");
              }}
              className="flex items-center gap-1 rounded-xl border border-rose-400/45 bg-rose-500/20 px-2.5 py-1.5 text-xs font-medium text-rose-700 transition hover:bg-rose-500/30"
            >
              <X className="h-3.5 w-3.5" />
              Réinitialiser
            </motion.button>
          )}
        </div>
      </Card>

      {/* Main Smart Spreadsheet Table */}
      <Card className="overflow-hidden" spotlight={false}>
        <div className="flex items-center justify-between border-b border-blue-900/[0.06] bg-blue-950/[0.02] px-4 py-2.5 text-[11px] text-slate-500">
          <div className="flex items-center gap-2">
            <Info className="h-3.5 w-3.5 text-blue-600" />
            <span>
              Cliquez sur <b className="text-slate-700">Service</b>, <b className="text-slate-700">FONCTION</b> (ex. Pilote),{" "}
              <b className="text-slate-700">Dates</b> ou <b className="text-slate-700">JAN–DÉC</b> pour modifier directement.
            </span>
          </div>
          <a href={api.exportUrl(exercice?.id)} className="flex items-center gap-1 text-blue-600 hover:text-blue-700">
            <Download className="h-3.5 w-3.5" />
            Télécharger .xlsx
          </a>
        </div>

        <div className="relative overflow-x-auto">
          {loading || storeLoading ? (
            <div className="space-y-2 p-6">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : (
            <table className="w-full border-collapse text-left text-xs">
              <thead className="sticky top-0 z-20 bg-white backdrop-blur-md">
                {/* Group Banner Row */}
                <tr className="border-b border-blue-900/[0.06] text-[10px] font-semibold uppercase tracking-widest">
                  <th colSpan={4} className="bg-blue-500/[0.08] px-3 py-1.5 text-blue-600">
                    Identité & Affectation (Smart Select)
                  </th>
                  <th colSpan={fullExcel ? 5 : 2} className="border-l border-blue-900/[0.06] bg-sky-500/[0.07] px-3 py-1.5 text-center text-sky-600">
                    Dates & Exercice
                  </th>
                  <th colSpan={fullExcel ? 9 : 3} className="border-l border-blue-900/[0.06] bg-indigo-500/[0.07] px-3 py-1.5 text-center text-indigo-600">
                    Formules automatiques Excel
                  </th>
                  <th colSpan={12} className="border-l border-blue-900/[0.06] bg-sky-500/[0.07] px-3 py-1.5 text-center text-sky-600">
                    Consommation mensuelle {annee} (cliquer pour saisir)
                  </th>
                  <th colSpan={2} className="border-l border-blue-900/[0.06] bg-emerald-500/[0.09] px-3 py-1.5 text-center text-emerald-600">
                    Solde
                  </th>
                </tr>

                {/* Exact Excel Column Headers */}
                <tr className="border-b border-blue-900/10 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  <th
                    onClick={() => toggleSort("matricule")}
                    className="sticky left-0 z-30 cursor-pointer whitespace-nowrap bg-white px-3 py-3 hover:text-slate-900"
                  >
                    <span className="inline-flex items-center gap-1">MAT <ArrowUpDown className="h-3 w-3 opacity-50" /></span>
                  </th>
                  <th
                    onClick={() => toggleSort("nom")}
                    className="sticky left-[82px] z-30 min-w-[205px] cursor-pointer whitespace-nowrap border-r border-blue-900/[0.07] bg-white px-3 py-3 shadow-[6px_0_16px_-6px_rgba(30,58,138,0.10)] hover:text-slate-900"
                  >
                    <span className="inline-flex items-center gap-1">NOM -PRENOM <ArrowUpDown className="h-3 w-3 opacity-50" /></span>
                  </th>
                  <th
                    onClick={() => toggleSort("service")}
                    className="min-w-[210px] cursor-pointer whitespace-nowrap px-3 py-3 hover:text-slate-900"
                  >
                    <span className="inline-flex items-center gap-1">Service <ArrowUpDown className="h-3 w-3 opacity-50" /></span>
                  </th>
                  <th
                    onClick={() => toggleSort("fonction")}
                    className="min-w-[165px] cursor-pointer whitespace-nowrap px-3 py-3 hover:text-slate-900"
                  >
                    <span className="inline-flex items-center gap-1">FONCTION <ArrowUpDown className="h-3 w-3 opacity-50" /></span>
                  </th>

                  {/* Dates */}
                  <th className="whitespace-nowrap border-l border-blue-900/[0.06] px-2.5 py-3 text-center">DATE ANCIEN</th>
                  <th className="whitespace-nowrap px-2.5 py-3 text-center">DATE EMB</th>
                  {fullExcel && (
                    <>
                      <th className="whitespace-nowrap px-2.5 py-3 text-center text-slate-500">CLÔTURE</th>
                      <th className="whitespace-nowrap px-2.5 py-3 text-center text-slate-500">AUJOURDHUI</th>
                      <th className="whitespace-nowrap px-2.5 py-3 text-center text-slate-500">DATE D EXERC</th>
                    </>
                  )}

                  {/* Formulas */}
                  {fullExcel && (
                    <>
                      <FormulaTh label={`NB MOIS ${anneePrev}`} formula={FORMULAS.nbMois2025} className="border-l border-blue-900/[0.06]" />
                      <FormulaTh label="NB MOIS" formula={FORMULAS.nbMois} />
                      <FormulaTh label="ANCIEN DEC" formula={FORMULAS.ancienDec} />
                      <FormulaTh label="NR ANN REEL" formula={FORMULAS.nrAnnReel} />
                      <FormulaTh label="NR MOIS (EX)" formula={FORMULAS.nrMoisLabel} />
                      <FormulaTh label="NR MOIS" formula={FORMULAS.nrMois} />
                    </>
                  )}
                  <FormulaTh
                    label={`DROIT ${annee}`}
                    formula={FORMULAS.droit}
                    accent="text-blue-600"
                    className={!fullExcel ? "border-l border-blue-900/[0.06]" : ""}
                  />
                  <FormulaTh label="ANCIEN" formula={FORMULAS.ancien} accent="text-sky-600" />
                  <FormulaTh label={`RELIQUAT ${anneePrev}`} formula={FORMULAS.reliquat} accent="text-amber-600" />

                  {/* 12 Months */}
                  {MOIS.map((m, idx) => (
                    <th
                      key={m}
                      className={cn(
                        "px-1.5 py-3 text-center font-mono text-[10px]",
                        idx === 0 && "border-l border-blue-900/[0.06]",
                      )}
                    >
                      {m}
                    </th>
                  ))}

                  {/* Banque (sticky right) */}
                  <th
                    onClick={() => toggleSort("banque")}
                    className="sticky right-[52px] z-30 cursor-pointer whitespace-nowrap border-l border-blue-900/[0.08] bg-white px-3 py-3 text-center text-emerald-600 shadow-[-8px_0_16px_-6px_rgba(30,58,138,0.10)]"
                  >
                    <Tip content={<code className="font-mono text-[11px] text-emerald-700">{FORMULAS.banque}</code>}>
                      <span className="inline-flex items-center gap-1">BANQUE DE CONGE <ArrowUpDown className="h-3 w-3 opacity-60" /></span>
                    </Tip>
                  </th>
                  <th className="sticky right-0 z-30 w-[52px] bg-white px-2 py-3 text-center" />
                </tr>
              </thead>

              <tbody className="divide-y divide-blue-900/[0.04]">
                <AnimatePresence initial={false}>
                  {visible.map((row) => {
                    const emp = row.employee;
                    const c = row.calc;
                    const bank = c.banque;
                    const bankStyle =
                      bank == null
                        ? "bg-blue-950/5 text-slate-500"
                        : bank < 0
                          ? "bg-rose-500/20 text-rose-700 ring-1 ring-rose-400/40"
                          : bank < 5
                            ? "bg-amber-500/20 text-amber-700 ring-1 ring-amber-400/35"
                            : "bg-emerald-500/15 text-emerald-700 ring-1 ring-emerald-400/30";

                    return (
                      <motion.tr
                        key={row.id}
                        layout="position"
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, x: -16 }}
                        transition={{ duration: 0.2 }}
                        className="group transition-colors hover:bg-blue-500/[0.055]"
                      >
                        {/* MAT (inline editable) */}
                        <td className="sticky left-0 z-10 whitespace-nowrap bg-white px-1.5 py-1.5 text-[11px] text-sky-600 group-hover:bg-blue-50">
                          <TextCell
                            value={emp.matricule}
                            mono
                            title="Cliquer pour modifier le matricule"
                            onCommit={(matricule) => onUpdateEmployee(row, { matricule })}
                            className="font-mono text-[11px] text-sky-600"
                          />
                        </td>

                        {/* NOM -PRENOM (Smart Combobox + inline rename) */}
                        <td className="sticky left-[82px] z-10 border-r border-blue-900/[0.09] bg-white px-2 py-1.5 shadow-[6px_0_16px_-6px_rgba(30,58,138,0.10)] group-hover:bg-blue-50">
                          {renamingId === row.id ? (
                            <input
                              autoFocus
                              defaultValue={emp.nomPrenom}
                              onBlur={async (e) => {
                                const next = e.target.value.trim().toUpperCase();
                                setRenamingId(null);
                                if (next && next !== emp.nomPrenom) await onUpdateEmployee(row, { nomPrenom: next });
                              }}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") (e.target as HTMLInputElement).blur();
                                if (e.key === "Escape") setRenamingId(null);
                              }}
                              className="h-8 w-full rounded-lg border border-sky-400 bg-white px-2 text-xs font-medium uppercase text-slate-900 outline-none ring-4 ring-sky-400/20"
                            />
                          ) : (
                            <div className="flex items-center gap-1">
                              <div className="min-w-0 flex-1">
                                <Combobox<Employee>
                                  items={employees}
                                  value={emp.id}
                                  getKey={(e) => e.id}
                                  getLabel={(e) => e.nomPrenom}
                                  getSearch={(e) => `${e.matricule} ${e.nomPrenom} ${e.fonction ?? ""} ${e.departement ?? ""}`}
                                  isDisabled={(e) => e.id !== emp.id && existingEmployeeIds.has(e.id)}
                                  disabledHint="Déjà présent dans cet exercice"
                                  panelWidth={340}
                                  searchPlaceholder="Rechercher un collaborateur…"
                                  onSelect={(e) => onSwapEmployee(row, e)}
                                  renderItem={(e, { query }) => (
                                    <div className="flex min-w-0 flex-1 items-center gap-2.5">
                                      <Avatar name={e.nomPrenom} size={26} />
                                      <div className="min-w-0 flex-1">
                                        <div className="flex items-center gap-1.5">
                                          <span className="font-mono text-[10px] text-sky-600">{e.matricule}</span>
                                          <span className="truncate text-xs font-medium text-slate-900">
                                            <Highlight text={e.nomPrenom} query={query} />
                                          </span>
                                        </div>
                                        <div className="truncate text-[10px] text-slate-500">
                                          {e.fonction ?? "—"} · {e.departement ?? "—"}
                                        </div>
                                      </div>
                                    </div>
                                  )}
                                  trigger={() => (
                                    <button
                                      type="button"
                                      className="flex w-full items-center gap-2.5 rounded-xl px-1.5 py-1 text-left transition hover:bg-blue-950/[0.08]"
                                    >
                                      <Avatar name={emp.nomPrenom} size={28} />
                                      <span className="truncate font-medium text-slate-900">{emp.nomPrenom}</span>
                                    </button>
                                  )}
                                />
                              </div>
                              <button
                                type="button"
                                onClick={() => setRenamingId(row.id)}
                                title="Renommer directement"
                                className="rounded-lg p-1 text-slate-500 opacity-0 transition hover:bg-blue-950/10 hover:text-sky-700 group-hover:opacity-100"
                              >
                                <Pencil className="h-3 w-3" />
                              </button>
                            </div>
                          )}
                        </td>

                        {/* SERVICE (Smart Combobox + Create on the fly) */}
                        <td className="px-2 py-1.5">
                          <Combobox<Ref>
                            items={departements}
                            value={emp.departementId}
                            getKey={(d) => d.id}
                            getLabel={(d) => d.nom}
                            panelWidth={320}
                            searchPlaceholder="Chercher ou créer un service…"
                            onSelect={(d) => onUpdateEmployee(row, { departementId: d.id, departementNom: null })}
                            onCreate={(nom) => onUpdateEmployee(row, { departementId: null, departementNom: nom })}
                            renderItem={(d, { query }) => (
                              <div className="flex w-full items-center justify-between gap-2">
                                <div className="flex min-w-0 items-center gap-2">
                                  <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: d.couleur ?? "#2f6bff" }} />
                                  <span className="truncate text-xs"><Highlight text={d.nom} query={query} /></span>
                                </div>
                                <span className="font-mono text-[10px] text-slate-500">{d.usage}</span>
                              </div>
                            )}
                            trigger={() => (
                              <button
                                type="button"
                                className="flex max-w-[230px] items-center gap-1 rounded-xl px-1.5 py-1 text-left transition hover:bg-blue-950/[0.06]"
                                title="Cliquer pour changer le service"
                              >
                                {emp.departement ? (
                                  <Badge color={emp.departementCouleur}>{emp.departement}</Badge>
                                ) : (
                                  <span className="text-[11px] italic text-slate-500">+ Assigner service</span>
                                )}
                              </button>
                            )}
                          />
                        </td>

                        {/* FONCTION / PILOTE (Smart Combobox + Create on the fly) */}
                        <td className="px-2 py-1.5">
                          <Combobox<Ref>
                            items={fonctions}
                            value={emp.fonctionId}
                            getKey={(f) => f.id}
                            getLabel={(f) => f.nom}
                            panelWidth={280}
                            searchPlaceholder="Chercher un pilote / fonction…"
                            onSelect={(f) => onUpdateEmployee(row, { fonctionId: f.id, fonctionNom: null })}
                            onCreate={(nom) => onUpdateEmployee(row, { fonctionId: null, fonctionNom: nom })}
                            renderItem={(f, { query }) => (
                              <div className="flex w-full items-center justify-between gap-2">
                                <span className="truncate text-xs"><Highlight text={f.nom} query={query} /></span>
                                <span className="rounded-md bg-blue-950/[0.06] px-1.5 py-0.5 font-mono text-[10px] text-slate-500">
                                  {f.usage}
                                </span>
                              </div>
                            )}
                            trigger={({ open }) => (
                              <button
                                type="button"
                                className={cn(
                                  "flex w-full items-center justify-between gap-1.5 rounded-xl border border-transparent px-2.5 py-1 text-left text-xs transition hover:border-blue-400/30 hover:bg-blue-500/10",
                                  open && "border-blue-400/50 bg-blue-500/15",
                                )}
                                title="Cliquer pour sélectionner ou rechercher une fonction / pilote"
                              >
                                <span className={cn("truncate", emp.fonction ? "font-medium text-slate-800" : "italic text-slate-500")}>
                                  {emp.fonction ?? "+ Fonction"}
                                </span>
                                <ChevronDown className="h-3 w-3 shrink-0 text-slate-500 opacity-0 transition group-hover:opacity-100" />
                              </button>
                            )}
                          />
                        </td>

                        {/* Dates */}
                        <td className="border-l border-blue-900/[0.05] px-1.5 py-1.5 text-center">
                          <DateCell
                            value={emp.dateAnciennete}
                            onCommit={(v) => onUpdateEmployee(row, { dateAnciennete: v })}
                          />
                        </td>
                        <td className="px-1.5 py-1.5 text-center">
                          <DateCell
                            value={emp.dateEmbauche}
                            onCommit={(v) => onUpdateEmployee(row, { dateEmbauche: v })}
                          />
                        </td>
                        {fullExcel && (
                          <>
                            <td className="whitespace-nowrap px-1.5 py-1.5 text-center">
                              <DateCell
                                subtle
                                value={exercice?.dateCloture ?? null}
                                onCommit={(v) => onUpdateExerciceDate("dateCloture", v)}
                              />
                            </td>
                            <td className="whitespace-nowrap px-1.5 py-1.5 text-center">
                              <DateCell
                                subtle
                                value={exercice?.dateReference ?? null}
                                onCommit={(v) => onUpdateExerciceDate("dateReference", v)}
                              />
                            </td>
                            <td className="whitespace-nowrap px-1.5 py-1.5 text-center">
                              <DateCell
                                subtle
                                value={exercice?.dateExercice ?? null}
                                onCommit={(v) => onUpdateExerciceDate("dateExercice", v)}
                              />
                            </td>
                          </>
                        )}

                        {/* Formula columns */}
                        {fullExcel && (
                          <>
                            <td className="border-l border-blue-900/[0.05] px-2.5 py-2 text-center font-mono text-slate-600">
                              {fmtNum(c.nbMois2025, 0)}
                            </td>
                            <td className="px-2.5 py-2 text-center font-mono text-slate-600">
                              {fmtNum(c.nbMois, 0)}
                            </td>
                            <td className="px-2.5 py-2 text-center font-mono text-slate-500">
                              {fmtNum(c.ancienDec, 2)}
                            </td>
                            <td className="px-2.5 py-2 text-center font-mono text-slate-500">
                              {fmtNum(c.nrAnnReel, 2)}
                            </td>
                            <td className="whitespace-nowrap px-2.5 py-2 text-center font-mono text-[11px] text-slate-500">
                              {c.nrMoisLabel ?? "—"}
                            </td>
                            <td className="px-2.5 py-2 text-center font-mono text-slate-600">
                              {fmtNum(c.nrMois, 0)}
                            </td>
                          </>
                        )}

                        <td className={cn("px-2.5 py-2 text-center", !fullExcel && "border-l border-blue-900/[0.05]")}>
                          <span className="inline-block rounded-lg bg-blue-500/15 px-2 py-0.5 font-mono font-semibold text-blue-700">
                            {fmtNum(c.droit, 1)}
                          </span>
                        </td>
                        <td className="px-2.5 py-2 text-center">
                          <span className={cn("inline-block rounded-lg px-2 py-0.5 font-mono", (c.ancien ?? 0) > 0 ? "bg-sky-500/15 font-semibold text-sky-700" : "text-slate-500")}>
                            {fmtNum(c.ancien, 1)}
                          </span>
                        </td>
                        <td className="px-2.5 py-2 text-center">
                          <span className="inline-block rounded-lg bg-amber-500/12 px-2 py-0.5 font-mono font-semibold text-amber-700">
                            {fmtNum(c.reliquat, 1)}
                          </span>
                        </td>

                        {/* 12 Month editable cells */}
                        {MOIS.map((m, idx) => (
                          <td
                            key={m}
                            className={cn("px-1 py-1.5 text-center", idx === 0 && "border-l border-blue-900/[0.05]")}
                          >
                            <MonthCell value={row.mois[idx] ?? 0} onCommit={(val) => onPatchMois(row, idx, val)} />
                          </td>
                        ))}

                        {/* BANQUE DE CONGE (sticky right) */}
                        <td className="sticky right-[52px] z-10 border-l border-blue-900/[0.07] bg-white px-3 py-1.5 text-center shadow-[-8px_0_16px_-6px_rgba(30,58,138,0.10)] group-hover:bg-blue-50">
                          <button
                            type="button"
                            onClick={() => setInspectRow(row)}
                            className={cn(
                              "inline-flex min-w-[68px] items-center justify-center gap-1 rounded-xl px-2.5 py-1 font-mono text-xs font-bold transition hover:scale-105",
                              bankStyle,
                            )}
                            title="Cliquer pour inspecter le détail des formules"
                          >
                            {bank != null && bank < 0 && <AlertTriangle className="h-3 w-3" />}
                            {fmtNum(bank, 1)}
                          </button>
                        </td>

                        {/* Row actions */}
                        <td className="sticky right-0 z-10 bg-white px-2 py-1.5 text-center group-hover:bg-blue-50">
                          <button
                            type="button"
                            onClick={() => onDeleteRow(row)}
                            className="rounded-lg p-1.5 text-slate-400 opacity-0 transition hover:bg-rose-500/15 hover:text-rose-600 group-hover:opacity-100"
                            title="Retirer de l'état de congé"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </motion.tr>
                    );
                  })}
                </AnimatePresence>

                {visible.length === 0 && (
                  <tr>
                    <td colSpan={33} className="py-16 text-center">
                      <div className="mx-auto max-w-sm space-y-2">
                        <p className="text-sm font-medium text-slate-600">Aucune ligne trouvée</p>
                        <p className="text-xs text-slate-500">
                          Modifiez vos filtres ou ajoutez des collaborateurs à l&apos;exercice {annee}.
                        </p>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>

              {/* Totals Footer */}
              {visible.length > 0 && (
                <tfoot className="border-t border-blue-900/10 bg-white font-mono text-xs font-semibold">
                  <tr>
                    <td className="sticky left-0 z-20 bg-white px-3 py-3 text-[10px] uppercase tracking-wider text-slate-500">
                      TOTAL
                    </td>
                    <td className="sticky left-[82px] z-20 border-r border-blue-900/[0.07] bg-white px-3 py-3 text-slate-700">
                      {visible.length} collaborateur(s)
                    </td>
                    <td colSpan={fullExcel ? 13 : 4} className="px-3 py-3 text-right text-[11px] font-normal text-slate-500">
                      Sommes calculées en temps réel :
                    </td>
                    <td className="px-2.5 py-3 text-center text-blue-600">{fmtNum(totals.droit, 1)}</td>
                    <td className="px-2.5 py-3 text-center text-sky-600">{fmtNum(totals.ancien, 1)}</td>
                    <td className="px-2.5 py-3 text-center text-amber-600">{fmtNum(totals.reliquat, 1)}</td>
                    {totals.mois.map((v, idx) => (
                      <td
                        key={idx}
                        className={cn(
                          "px-1 py-3 text-center",
                          idx === 0 && "border-l border-blue-900/[0.06]",
                          v > 0 ? "text-sky-700" : "text-slate-400",
                        )}
                      >
                        {v > 0 ? fmtNum(v, 1) : "·"}
                      </td>
                    ))}
                    <td className="sticky right-[52px] z-20 border-l border-blue-900/[0.08] bg-white px-3 py-3 text-center text-emerald-600">
                      {fmtNum(totals.banque, 1)}
                    </td>
                    <td className="sticky right-0 z-20 bg-white" />
                  </tr>
                </tfoot>
              )}
            </table>
          )}
        </div>
      </Card>

      {/* Modal: Excel Auto-Import */}
      <ExcelImportModal
        open={importOpen}
        onClose={() => {
          setImportOpen(false);
          setDroppedFile(null);
        }}
        initialFile={droppedFile}
      />

      {/* Modal: Add Employee to Exercice */}
      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title={`Ajouter à l'état de congé ${annee}`}
        subtitle="Sélectionnez un collaborateur de la société pour l'intégrer au tableau"
        width={480}
        icon={<UserPlus className="h-5 w-5" />}
      >
        {availableEmployees.length === 0 ? (
          <div className="space-y-4 py-6 text-center">
            <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-emerald-500/15 text-emerald-600">
              <Check className="h-6 w-6" />
            </div>
            <p className="text-sm text-slate-600">Tous les collaborateurs actifs sont déjà dans l&apos;exercice {annee}.</p>
            <p className="text-xs text-slate-500">
              Vous pouvez ajouter de nouveaux collaborateurs depuis l&apos;espace <b>Personnel</b>.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            <Combobox<Employee>
              items={availableEmployees}
              getKey={(e) => e.id}
              getLabel={(e) => `${e.matricule} — ${e.nomPrenom}`}
              getSearch={(e) => `${e.matricule} ${e.nomPrenom} ${e.fonction ?? ""} ${e.departement ?? ""}`}
              placeholder="Choisir un collaborateur…"
              searchPlaceholder="Rechercher par nom, matricule, pilote…"
              onSelect={onAddRow}
              renderItem={(e, { query }) => (
                <div className="flex min-w-0 flex-1 items-center gap-2.5">
                  <Avatar name={e.nomPrenom} size={28} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-[11px] text-blue-600">{e.matricule}</span>
                      <span className="truncate text-xs font-medium text-slate-900">
                        <Highlight text={e.nomPrenom} query={query} />
                      </span>
                    </div>
                    <div className="truncate text-[10px] text-slate-500">
                      {e.fonction ?? "—"} · {e.departement ?? "—"}
                    </div>
                  </div>
                </div>
              )}
            />
            <div className="flex justify-end pt-2">
              <Button variant="subtle" size="sm" loading={busyAll} onClick={async () => { await onAddAll(); setAddOpen(false); }}>
                <Plus className="h-3.5 w-3.5" />
                Tout ajouter ({availableEmployees.length})
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Modal: Formula Inspector */}
      <Modal
        open={!!inspectRow}
        onClose={() => setInspectRow(null)}
        title={inspectRow ? inspectRow.employee.nomPrenom : ""}
        subtitle={inspectRow ? `Matricule ${inspectRow.employee.matricule} · Détail des formules Excel` : ""}
        width={600}
        icon={<Calculator className="h-5 w-5" />}
      >
        {inspectRow && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              {inspectRow.employee.departement && (
                <Badge color={inspectRow.employee.departementCouleur}>{inspectRow.employee.departement}</Badge>
              )}
              {inspectRow.employee.fonction && <Badge color="#0ea5e9">{inspectRow.employee.fonction}</Badge>}
              <span className="ml-auto font-mono text-xs text-slate-500">
                Embauche : {fmtDate(inspectRow.employee.dateEmbauche)}
              </span>
            </div>

            <div className="divide-y divide-blue-900/[0.06] overflow-hidden rounded-2xl border border-blue-900/[0.08] bg-blue-950/[0.02]">
              {[
                { col: "J", name: `NB MOIS ${anneePrev}`, formula: FORMULAS.nbMois2025, val: fmtNum(inspectRow.calc.nbMois2025, 0) },
                { col: "K", name: "NB MOIS", formula: FORMULAS.nbMois, val: fmtNum(inspectRow.calc.nbMois, 0) },
                { col: "L", name: "ANCIEN DEC", formula: FORMULAS.ancienDec, val: fmtNum(inspectRow.calc.ancienDec, 3) },
                { col: "M", name: "NR ANN REEL", formula: FORMULAS.nrAnnReel, val: fmtNum(inspectRow.calc.nrAnnReel, 3) },
                { col: "N", name: "NR MOIS (EXERCICE)", formula: FORMULAS.nrMoisLabel, val: inspectRow.calc.nrMoisLabel ?? "—" },
                { col: "O", name: "NR MOIS", formula: FORMULAS.nrMois, val: fmtNum(inspectRow.calc.nrMois, 0) },
                { col: "P", name: `DROIT ${annee}`, formula: FORMULAS.droit, val: `${fmtNum(inspectRow.calc.droit, 1)} j`, hi: "text-blue-600" },
                { col: "Q", name: "ANCIEN (Bonus)", formula: FORMULAS.ancien, val: `${fmtNum(inspectRow.calc.ancien, 1)} j`, hi: "text-sky-600" },
                { col: "R", name: `RELIQUAT ${anneePrev}`, formula: FORMULAS.reliquat, val: `${fmtNum(inspectRow.calc.reliquat, 1)} j`, hi: "text-amber-600" },
                { col: "S:AD", name: "TOTAL PRIS (JAN–DÉC)", formula: "=SOMME(S:AD)", val: `${fmtNum(inspectRow.calc.totalPris, 1)} j` },
                { col: "AE", name: "BANQUE DE CONGE", formula: FORMULAS.banque, val: `${fmtNum(inspectRow.calc.banque, 1)} j`, hi: "text-emerald-600 text-base font-bold" },
              ].map((item) => (
                <div key={item.col} className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-blue-950/[0.07] px-1.5 py-0.5 font-mono text-[10px] text-slate-500">
                        {item.col}
                      </span>
                      <span className="font-medium text-slate-900">{item.name}</span>
                    </div>
                    <code className="mt-0.5 block truncate font-mono text-[10px] text-slate-500">{item.formula}</code>
                  </div>
                  <span className={cn("shrink-0 font-mono text-sm font-semibold text-slate-700", item.hi)}>{item.val}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
