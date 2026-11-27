"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  CheckCircle2,
  CloudUpload,
  FileSpreadsheet,
  Layers,
  RefreshCw,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import React, { useRef, useState } from "react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { cn, fmtNum } from "@/lib/utils";
import { useStore } from "./store";
import { Badge, Button, Modal } from "./ui";

type ImportResult = Awaited<ReturnType<typeof api.importExcel>>;

export function ExcelImportModal({
  open,
  onClose,
  initialFile,
}: {
  open: boolean;
  onClose: () => void;
  initialFile?: File | null;
}) {
  const { exercice, setExerciceId, reloadExercices, reloadEmployees, reloadRefs, bump } = useStore();
  const [file, setFile] = useState<File | null>(initialFile ?? null);
  const [dragOver, setDragOver] = useState(false);
  const [replace, setReplace] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (initialFile) {
      setFile(initialFile);
      setResult(null);
    }
  }, [initialFile]);

  const resetAndClose = () => {
    setFile(null);
    setResult(null);
    setDragOver(false);
    onClose();
  };

  const pickFile = (f?: File | null) => {
    if (!f) return;
    if (!/\.(xlsx|xls)$/i.test(f.name)) {
      toast.error("Veuillez sélectionner un fichier Excel (.xlsx ou .xls)");
      return;
    }
    setFile(f);
    setResult(null);
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    pickFile(e.dataTransfer.files?.[0]);
  };

  const runImport = async () => {
    if (!file) return;
    setUploading(true);
    try {
      const res = await api.importExcel(file, exercice?.id, replace);
      setResult(res);
      toast.success(`${res.lignes} ligne(s) importée(s) automatiquement !`);
      await Promise.all([reloadExercices(), reloadEmployees(), reloadRefs()]);
      if (res.exerciceId) setExerciceId(res.exerciceId);
      bump();
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={resetAndClose}
      title="Importer un fichier Excel (.xlsx)"
      subtitle="Remplit automatiquement le personnel, les services, les fonctions/pilotes, les 12 mois et toutes les formules"
      width={620}
      icon={<FileSpreadsheet className="h-5 w-5" />}
    >
      <div className="space-y-5">
        <AnimatePresence mode="wait">
          {!result ? (
            <motion.div
              key="upload"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="space-y-4"
            >
              {/* Animated Dropzone */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={onDrop}
                onClick={() => inputRef.current?.click()}
                className={cn(
                  "beam-border group relative flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-all duration-300",
                  dragOver
                    ? "scale-[1.01] border-sky-400 bg-sky-500/10"
                    : file
                      ? "border-emerald-400/50 bg-emerald-500/[0.06]"
                      : "border-blue-900/15 bg-blue-950/[0.025] hover:border-blue-400/60 hover:bg-blue-500/[0.06]",
                )}
              >
                <input
                  ref={inputRef}
                  type="file"
                  accept=".xlsx,.xls"
                  className="hidden"
                  onChange={(e) => pickFile(e.target.files?.[0])}
                />

                <motion.div
                  animate={dragOver ? { y: -6, scale: 1.08 } : { y: [0, -5, 0] }}
                  transition={dragOver ? { duration: 0.2 } : { duration: 3, repeat: Infinity, ease: "easeInOut" }}
                  className={cn(
                    "mb-4 grid h-16 w-16 place-items-center rounded-2xl ring-1 transition-colors",
                    file
                      ? "bg-emerald-500/20 text-emerald-600 ring-emerald-400/40"
                      : "bg-gradient-to-br from-blue-500/25 to-sky-500/20 text-blue-700 ring-blue-400/35",
                  )}
                >
                  {file ? <FileSpreadsheet className="h-8 w-8" /> : <CloudUpload className="h-8 w-8" />}
                </motion.div>

                {file ? (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-center gap-2">
                      <span className="text-sm font-semibold text-slate-900">{file.name}</span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setFile(null);
                        }}
                        className="rounded-lg p-1 text-slate-500 hover:bg-blue-950/10 hover:text-slate-900"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <p className="font-mono text-xs text-emerald-600">
                      {(file.size / 1024).toFixed(1)} Ko · Prêt pour l&apos;import automatique
                    </p>
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <p className="text-sm font-medium text-slate-900">
                      Glissez-déposez votre fichier Excel ici, ou <span className="text-blue-600 underline">parcourez</span>
                    </p>
                    <p className="text-xs text-slate-500">
                      Format supporté : <code className="text-sky-600">.xlsx</code> / <code className="text-sky-600">.xls</code> (format État de Congé Kyntus)
                    </p>
                  </div>
                )}
              </div>

              {/* Mode Selection */}
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setReplace(false)}
                  className={cn(
                    "flex items-start gap-2.5 rounded-2xl border p-3 text-left transition",
                    !replace
                      ? "border-blue-400/60 bg-blue-500/15 ring-1 ring-blue-400/30"
                      : "border-blue-900/[0.08] bg-blue-950/[0.02] hover:bg-blue-950/[0.04]",
                  )}
                >
                  <Layers className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                  <div>
                    <div className="text-xs font-semibold text-slate-900">Fusion intelligente</div>
                    <div className="mt-0.5 text-[11px] text-slate-500">
                      Ajoute les nouveaux matricules et met à jour ceux qui existent déjà.
                    </div>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setReplace(true)}
                  className={cn(
                    "flex items-start gap-2.5 rounded-2xl border p-3 text-left transition",
                    replace
                      ? "border-amber-400/60 bg-amber-500/15 ring-1 ring-amber-400/30"
                      : "border-blue-900/[0.08] bg-blue-950/[0.02] hover:bg-blue-950/[0.04]",
                  )}
                >
                  <RefreshCw className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  <div>
                    <div className="text-xs font-semibold text-slate-900">Remplacer l&apos;exercice</div>
                    <div className="mt-0.5 text-[11px] text-slate-500">
                      Vide les lignes de l&apos;exercice {exercice?.annee ?? ""} avant d&apos;importer le fichier.
                    </div>
                  </div>
                </button>
              </div>

              {/* Auto-detected columns info */}
              <div className="rounded-2xl border border-blue-900/[0.07] bg-blue-950/[0.02] p-3.5 text-xs">
                <div className="mb-2 flex items-center gap-1.5 font-medium text-blue-700">
                  <Sparkles className="h-3.5 w-3.5" />
                  Remplissage automatique inclus :
                </div>
                <div className="flex flex-wrap gap-1.5 text-[11px] text-slate-600">
                  {["MAT & NOM", "Services (auto-créés)", "Fonctions / Pilotes", "Dates Ancien & Emb", "Dates Exercice (G/H/I)", "JAN → DÉC", "10 Formules Excel"].map((t) => (
                    <span key={t} className="rounded-lg border border-blue-900/[0.07] bg-blue-950/[0.03] px-2 py-0.5">
                      {t}
                    </span>
                  ))}
                </div>
              </div>

              {/* Progress bar when uploading */}
              {uploading && (
                <div className="space-y-1.5">
                  <div className="flex justify-between text-[11px] text-blue-600">
                    <span>Analyse du classeur & recalcul des formules…</span>
                    <span>En cours</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-blue-950/10">
                    <motion.div
                      initial={{ x: "-100%" }}
                      animate={{ x: "100%" }}
                      transition={{ duration: 1.1, repeat: Infinity, ease: "easeInOut" }}
                      className="h-full w-1/2 rounded-full bg-gradient-to-r from-blue-500 via-sky-400 to-indigo-500"
                    />
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-1">
                <Button type="button" variant="ghost" onClick={resetAndClose}>
                  Annuler
                </Button>
                <Button type="button" disabled={!file} loading={uploading} onClick={runImport} className="glow-btn">
                  <Upload className="h-4 w-4" />
                  Lancer l&apos;import automatique
                </Button>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="success"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              className="space-y-4"
            >
              <div className="flex items-center gap-3 rounded-2xl border border-emerald-400/35 bg-emerald-500/10 p-4">
                <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-emerald-500/20 text-emerald-600">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    Import terminé avec succès — Exercice {result.exerciceAnnee ?? exercice?.annee}
                  </h3>
                  <p className="text-xs text-emerald-700/80">
                    Toutes les lignes, les menus intelligents et le tableau de bord ont été mis à jour.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                {[
                  { label: "Lignes traitées", val: result.lignes, color: "text-slate-900" },
                  { label: "Nouveaux créés", val: result.crees, color: "text-emerald-600" },
                  { label: "Mis à jour", val: result.misAJour, color: "text-sky-600" },
                ].map((s) => (
                  <div key={s.label} className="rounded-2xl border border-blue-900/[0.08] bg-blue-950/[0.03] p-3 text-center">
                    <div className={cn("font-mono text-2xl font-bold", s.color)}>{s.val}</div>
                    <div className="mt-0.5 text-[11px] text-slate-500">{s.label}</div>
                  </div>
                ))}
              </div>

              {result.apercu?.length > 0 && (
                <div className="overflow-hidden rounded-2xl border border-blue-900/[0.08] bg-blue-950/[0.02]">
                  <div className="border-b border-blue-900/[0.06] px-3 py-2 text-[11px] font-medium text-slate-500">
                    Aperçu des données importées ({result.apercu.length} premières lignes)
                  </div>
                  <div className="divide-y divide-blue-900/[0.05] text-xs">
                    {result.apercu.map((r, i) => (
                      <div key={i} className="flex items-center justify-between gap-2 px-3 py-2">
                        <div className="min-w-0 flex-1">
                          <span className="mr-2 font-mono text-[11px] text-blue-600">{r.matricule}</span>
                          <span className="font-medium text-slate-900">{r.nomPrenom}</span>
                        </div>
                        <Badge color="#0ea5e9">{r.fonction}</Badge>
                        <span className="font-mono text-[11px] text-slate-600">{fmtNum(r.totalPris, 1)} j</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-1">
                <Button variant="outline" size="sm" onClick={() => { setResult(null); setFile(null); }}>
                  Importer un autre fichier
                </Button>
                <Button size="sm" onClick={resetAndClose}>
                  Voir le tableau
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </Modal>
  );
}
