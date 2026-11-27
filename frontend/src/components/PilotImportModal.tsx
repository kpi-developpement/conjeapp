"use client";

import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, CheckCircle2, Download, FileSpreadsheet, RefreshCw, Rocket, Sparkles, UploadCloud, UserPlus, Users } from "lucide-react";
import React, { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import type { PersonnelImportResult } from "@/lib/types";
import { cn, fmtDate, fmtNum } from "@/lib/utils";
import { useStore } from "./store";
import { AnimatedNumber, Avatar, Badge, Button, Modal } from "./ui";

const COL_LABELS: Record<string, string> = {
  MAT: "Matricule",
  NOM_PRENOM: "Nom & prénom",
  NOM: "Nom",
  PRENOM: "Prénom",
  SERVICE: "Service",
  FONCTION: "Fonction / pilote",
  DATE_ANC: "Date ancienneté",
  DATE_EMB: "Date embauche",
  EMAIL: "Email",
  TEL: "Téléphone",
  ACTIF: "Statut",
  DATE_REF: "Aujourd'hui",
  DATE_EXERC: "Date d'exercice",
  MOIS: "Jours pris",
};

type Step = "drop" | "analysing" | "preview" | "importing" | "done";

/**
 * Injection d'un fichier de pilotes / collaborateurs (.xlsx, .xls, .csv).
 * 1. dépôt du fichier → 2. analyse (aperçu sans écriture) → 3. injection en base.
 */
export function PilotImportModal({ open, onClose, initialFile }: { open: boolean; onClose: () => void; initialFile?: File | null }) {
  const { exercice, reloadEmployees, reloadRefs, bump } = useStore();
  const [step, setStep] = useState<Step>("drop");
  const [file, setFile] = useState<File | null>(null);
  const [drag, setDrag] = useState(false);
  const [addToExercice, setAddToExercice] = useState(true);
  const [preview, setPreview] = useState<PersonnelImportResult | null>(null);
  const [result, setResult] = useState<PersonnelImportResult | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setStep("drop");
    setFile(null);
    setPreview(null);
    setResult(null);
    setErr(null);
    if (initialFile) analyse(initialFile);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialFile]);

  const analyse = async (f: File) => {
    if (!/\.(xlsx|xls|csv|txt)$/i.test(f.name)) {
      setErr("Format non supporté — utilisez un fichier .xlsx, .xls ou .csv");
      return;
    }
    setErr(null);
    setFile(f);
    setStep("analysing");
    try {
      const r = await api.importPersonnel(f, { dryRun: true, addToExercice, exerciceId: exercice?.id });
      setPreview(r);
      setStep("preview");
    } catch (e) {
      setErr((e as Error).message);
      setStep("drop");
    }
  };

  const inject = async () => {
    if (!file) return;
    setStep("importing");
    try {
      const r = await api.importPersonnel(file, { dryRun: false, addToExercice, exerciceId: exercice?.id });
      setResult(r);
      await Promise.all([reloadEmployees(), reloadRefs()]);
      bump();
      setStep("done");
      toast.success(`${r.lignes} pilote(s) injecté(s) : ${r.crees} nouveau(x), ${r.misAJour} mis à jour`);
    } catch (e) {
      toast.error((e as Error).message);
      setStep("preview");
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Injecter un fichier de pilotes"
      subtitle="Excel ou CSV · les colonnes sont reconnues automatiquement, dans n'importe quel ordre"
      width={step === "preview" ? 860 : 620}
      icon={<UploadCloud className="h-5 w-5" />}
    >
      <AnimatePresence mode="wait">
        {(step === "drop" || step === "analysing") && (
          <motion.div key="drop" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="space-y-4">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
              onDragLeave={() => setDrag(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDrag(false);
                const f = e.dataTransfer.files?.[0];
                if (f) analyse(f);
              }}
              disabled={step === "analysing"}
              className={cn(
                "group relative flex w-full flex-col items-center justify-center gap-3 overflow-hidden rounded-3xl border-2 border-dashed px-6 py-12 text-center transition-all duration-300",
                drag ? "scale-[1.01] border-blue-500 bg-blue-50" : "border-blue-200 bg-gradient-to-b from-white to-blue-50/60 hover:border-blue-400 hover:bg-blue-50/70",
              )}
            >
              {/* anneaux radar */}
              <span className="pointer-events-none absolute left-1/2 top-[42%] h-40 w-40 -translate-x-1/2 -translate-y-1/2 rounded-full border border-blue-300/50 opacity-0 transition group-hover:animate-ping group-hover:opacity-100" />
              <motion.div
                animate={step === "analysing" ? { rotate: 360 } : drag ? { y: -6, scale: 1.1 } : { y: [0, -6, 0] }}
                transition={step === "analysing" ? { repeat: Infinity, duration: 1.2, ease: "linear" } : { repeat: drag ? 0 : Infinity, duration: 2.6 }}
                className="relative grid h-16 w-16 place-items-center rounded-2xl bg-gradient-to-br from-blue-500 to-blue-700 text-white shadow-[0_14px_30px_-12px_rgba(31,85,240,0.9)]"
              >
                {step === "analysing" ? <RefreshCw className="h-7 w-7" /> : <UploadCloud className="h-7 w-7" />}
              </motion.div>
              <div className="relative">
                <p className="text-base font-semibold text-slate-800">
                  {step === "analysing" ? `Analyse de ${file?.name}…` : drag ? "Relâchez pour analyser" : "Glissez votre fichier ici ou cliquez pour parcourir"}
                </p>
                <p className="mt-1 text-xs text-slate-500">.xlsx · .xls · .csv — une ligne par pilote / collaborateur</p>
              </div>
            </button>
            <input
              ref={inputRef}
              type="file"
              accept=".xlsx,.xls,.csv,.txt"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) analyse(f);
                e.target.value = "";
              }}
            />

            {err && (
              <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className="flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{err}</span>
              </motion.div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-blue-900/[0.08] bg-white p-4">
                <p className="label">Colonnes reconnues</p>
                <div className="flex flex-wrap gap-1.5">
                  {["MAT", "NOM -PRENOM", "Service", "FONCTION", "DATE ANCIEN", "DATE EMB", "Email", "Téléphone", "JAN…DÉC"].map((c) => (
                    <span key={c} className="rounded-md bg-blue-50 px-1.5 py-0.5 font-mono text-[10px] text-blue-700 ring-1 ring-blue-100">{c}</span>
                  ))}
                </div>
                <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
                  Synonymes acceptés : Nom + Prénom séparés, Poste, Département, Pôle, Date d&apos;entrée, GSM…
                </p>
              </div>
              <div className="flex flex-col justify-between gap-3 rounded-2xl border border-blue-900/[0.08] bg-white p-4">
                <label className="flex cursor-pointer items-start gap-2.5 text-xs text-slate-700">
                  <input type="checkbox" checked={addToExercice} onChange={(e) => setAddToExercice(e.target.checked)} className="mt-0.5 h-4 w-4 accent-blue-600" />
                  <span>
                    Ajouter les pilotes à l&apos;état de congé <b className="text-blue-700">{exercice?.annee ?? ""}</b>
                    <span className="block text-[11px] text-slate-500">Les jours JAN…DÉC du fichier sont repris s&apos;ils sont présents</span>
                  </span>
                </label>
                <a href={api.personnelTemplateUrl()} className="inline-flex items-center gap-1.5 self-start rounded-lg px-2 py-1 text-xs font-semibold text-blue-700 transition hover:bg-blue-50">
                  <Download className="h-3.5 w-3.5" /> Télécharger le modèle Excel
                </a>
              </div>
            </div>
          </motion.div>
        )}

        {(step === "preview" || step === "importing") && preview && (
          <motion.div key="preview" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="space-y-4">
            <div className="flex items-center gap-3 rounded-2xl border border-blue-900/[0.08] bg-white px-4 py-3">
              <FileSpreadsheet className="h-5 w-5 text-blue-600" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-slate-800">{file?.name}</p>
                <p className="text-[11px] text-slate-500">Aperçu — rien n&apos;est encore enregistré</p>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setStep("drop")}>Changer de fichier</Button>
            </div>

            <div className="grid grid-cols-3 gap-3">
              {[
                { label: "Pilotes détectés", value: preview.lignes, icon: Users, tone: "text-blue-700 bg-blue-50" },
                { label: "Nouveaux", value: preview.crees, icon: UserPlus, tone: "text-emerald-700 bg-emerald-50" },
                { label: "Mises à jour", value: preview.misAJour, icon: RefreshCw, tone: "text-sky-700 bg-sky-50" },
              ].map((s, i) => (
                <motion.div
                  key={s.label}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.06 }}
                  className="flex items-center gap-3 rounded-2xl border border-blue-900/[0.08] bg-white p-3"
                >
                  <div className={cn("grid h-10 w-10 place-items-center rounded-xl", s.tone)}>
                    <s.icon className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="font-mono text-xl font-semibold text-slate-900"><AnimatedNumber value={s.value} /></div>
                    <div className="text-[11px] text-slate-500">{s.label}</div>
                  </div>
                </motion.div>
              ))}
            </div>

            <div>
              <p className="label">Colonnes détectées dans votre fichier</p>
              <div className="flex flex-wrap gap-1.5">
                {Object.entries(preview.colonnes).map(([k, v], i) => (
                  <motion.span
                    key={k}
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.1 + i * 0.03 }}
                    className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-[11px] text-blue-800"
                  >
                    <CheckCircle2 className="h-3 w-3 text-blue-600" />
                    <b>{COL_LABELS[k] ?? k}</b>
                    <span className="text-blue-500">← « {v} »</span>
                  </motion.span>
                ))}
              </div>
            </div>

            <div className="overflow-hidden rounded-2xl border border-blue-900/[0.08] bg-white">
              <div className="max-h-[300px] overflow-auto">
                <table className="w-full text-left text-xs">
                  <thead className="sticky top-0 z-10 bg-blue-50/95 text-[10px] uppercase tracking-wider text-blue-900/70 backdrop-blur">
                    <tr>
                      <th className="px-3 py-2">Statut</th>
                      <th className="px-3 py-2">MAT</th>
                      <th className="px-3 py-2">Pilote</th>
                      <th className="px-3 py-2">Service</th>
                      <th className="px-3 py-2">Fonction</th>
                      <th className="px-3 py-2">Ancien</th>
                      <th className="px-3 py-2">Emb.</th>
                      <th className="px-3 py-2 text-right">Jours pris</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-blue-900/[0.05]">
                    {preview.apercu.map((r, i) => (
                      <motion.tr
                        key={r.ligne}
                        initial={{ opacity: 0, x: -6 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: Math.min(i, 20) * 0.02 }}
                        className="hover:bg-blue-50/50"
                      >
                        <td className="px-3 py-2">
                          {r.statut === "nouveau" ? (
                            <span className="chip bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200">Nouveau</span>
                          ) : (
                            <span className="chip bg-sky-50 text-sky-700 ring-1 ring-sky-200">Mise à jour</span>
                          )}
                        </td>
                        <td className="px-3 py-2 font-mono text-blue-700">{r.matricule}</td>
                        <td className="px-3 py-2">
                          <div className="flex items-center gap-2">
                            <Avatar name={r.nomPrenom} size={24} />
                            <span className="font-medium text-slate-800">{r.nomPrenom}</span>
                          </div>
                        </td>
                        <td className="max-w-[180px] px-3 py-2">{r.service ? <Badge color="#2f6bff">{r.service}</Badge> : <span className="text-slate-400">—</span>}</td>
                        <td className="px-3 py-2 text-slate-700">{r.fonction ?? <span className="text-slate-400">—</span>}</td>
                        <td className="px-3 py-2 font-mono text-slate-500">{fmtDate(r.dateAnciennete)}</td>
                        <td className="px-3 py-2 font-mono text-slate-500">{fmtDate(r.dateEmbauche)}</td>
                        <td className="px-3 py-2 text-right font-mono text-slate-700">{r.totalPris == null ? "—" : fmtNum(r.totalPris, 1)}</td>
                      </motion.tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {preview.erreurs.length > 0 && (
              <details className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-800">
                <summary className="cursor-pointer font-semibold">
                  <AlertTriangle className="mr-1 inline h-3.5 w-3.5" /> {preview.erreurs.length} avertissement(s)
                </summary>
                <ul className="mt-2 max-h-28 space-y-0.5 overflow-auto">
                  {preview.erreurs.map((e, i) => <li key={i}>Ligne {e.ligne} : {e.message}</li>)}
                </ul>
              </details>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-600">
                <input type="checkbox" checked={addToExercice} onChange={(e) => setAddToExercice(e.target.checked)} className="h-4 w-4 accent-blue-600" />
                Ajouter à l&apos;état de congé {exercice?.annee}
              </label>
              <div className="flex gap-2">
                <Button variant="ghost" onClick={onClose}>Annuler</Button>
                <Button onClick={inject} loading={step === "importing"} className="glow-btn">
                  <Rocket className="h-4 w-4" />
                  Injecter {preview.lignes} pilote{preview.lignes > 1 ? "s" : ""}
                </Button>
              </div>
            </div>
          </motion.div>
        )}

        {step === "done" && result && (
          <motion.div key="done" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="flex flex-col items-center gap-4 py-8 text-center">
            <motion.div
              initial={{ scale: 0, rotate: -40 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: "spring", stiffness: 260, damping: 14 }}
              className="relative grid h-20 w-20 place-items-center rounded-full bg-gradient-to-br from-blue-500 to-blue-700 text-white shadow-[0_18px_40px_-14px_rgba(31,85,240,0.9)]"
            >
              <CheckCircle2 className="h-10 w-10" />
              {Array.from({ length: 10 }).map((_, i) => (
                <motion.span
                  key={i}
                  className="absolute h-1.5 w-1.5 rounded-full bg-blue-400"
                  initial={{ x: 0, y: 0, opacity: 1 }}
                  animate={{ x: Math.cos((i / 10) * Math.PI * 2) * 70, y: Math.sin((i / 10) * Math.PI * 2) * 70, opacity: 0 }}
                  transition={{ duration: 0.9, delay: 0.15 }}
                />
              ))}
            </motion.div>
            <div>
              <h3 className="text-xl font-bold text-slate-900">Pilotes injectés avec succès</h3>
              <p className="mt-1 text-sm text-slate-500">
                <b className="text-emerald-600">{result.crees}</b> nouveau(x) · <b className="text-sky-600">{result.misAJour}</b> mis à jour
                {result.exerciceAnnee && <> · ajoutés à l&apos;état <b className="text-blue-700">{result.exerciceAnnee}</b></>}
              </p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setStep("drop")}>
                <Sparkles className="h-4 w-4" /> Importer un autre fichier
              </Button>
              <Button onClick={onClose}>Terminer</Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </Modal>
  );
}
