"use client";

import { motion } from "framer-motion";
import { Briefcase, Building2, CalendarDays, CheckCircle2, Plus, Settings, Trash2 } from "lucide-react";
import React, { useState } from "react";
import { toast } from "sonner";
import { DatePicker } from "@/components/DatePicker";
import { useStore } from "@/components/store";
import { Badge, Button, Card, Field, PageHeader } from "@/components/ui";
import { api } from "@/lib/api";
import { cn, fmtDate } from "@/lib/utils";

const COLORS = ["#1f55f0", "#0ea5e9", "#6366f1", "#14b8a6", "#f59e0b", "#0b1f5c", "#38bdf8", "#10b981", "#8b5cf6", "#f43f5e"];

export default function ParametresPage() {
  const { exercices, departements, fonctions, reloadExercices, reloadRefs, bump } = useStore();

  const [newService, setNewService] = useState("");
  const [newColor, setNewColor] = useState(COLORS[0]);
  const [newFonction, setNewFonction] = useState("");
  const [newAnnee, setNewAnnee] = useState(String(new Date().getFullYear() + 1));

  const addService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newService.trim()) return;
    try {
      await api.createDepartement(newService.trim(), newColor);
      setNewService("");
      await reloadRefs();
      toast.success("Service ajouté");
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  const delService = async (id: number) => {
    try {
      await api.deleteDepartement(id);
      await reloadRefs();
      toast.success("Service supprimé");
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  const addFonction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFonction.trim()) return;
    try {
      await api.createFonction(newFonction.trim());
      setNewFonction("");
      await reloadRefs();
      toast.success("Fonction ajoutée");
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  const delFonction = async (id: number) => {
    try {
      await api.deleteFonction(id);
      await reloadRefs();
      toast.success("Fonction supprimée");
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  const addExercice = async (e: React.FormEvent) => {
    e.preventDefault();
    const annee = Number(newAnnee);
    if (!annee || annee < 2000 || annee > 2100) {
      toast.error("Année invalide");
      return;
    }
    try {
      await api.createExercice({ annee, actif: false });
      await reloadExercices();
      toast.success(`Exercice ${annee} créé`);
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  const updateEx = async (id: number, patch: Record<string, unknown>) => {
    try {
      await api.updateExercice(id, patch);
      await reloadExercices();
      bump();
      toast.success("Exercice mis à jour");
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Paramètres & Référentiels"
        subtitle="Configurez les exercices (dates G, H, I du fichier Excel), les services et les fonctions/pilotes"
        icon={<Settings className="h-6 w-6" />}
      />

      {/* Exercices */}
      <Card className="p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <CalendarDays className="h-5 w-5 text-sky-600" />
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Exercices de congé</h2>
              <p className="text-xs text-slate-500">
                Définit les colonnes communes du fichier Excel : Clôture (G), AUJOURDHUI (H) et DATE D EXERC (I).
              </p>
            </div>
          </div>
          <form onSubmit={addExercice} className="flex items-center gap-2">
            <input
              type="number"
              value={newAnnee}
              onChange={(e) => setNewAnnee(e.target.value)}
              className="input h-9 w-24 font-mono text-xs"
              placeholder="2027"
            />
            <Button type="submit" size="sm">
              <Plus className="h-3.5 w-3.5" />
              Créer exercice
            </Button>
          </form>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          {exercices.map((x) => (
            <motion.div
              key={x.id}
              layout
              className={cn(
                "rounded-2xl border p-4 transition",
                x.actif ? "border-blue-400/40 bg-blue-500/[0.08]" : "border-blue-900/[0.07] bg-blue-950/[0.02]",
              )}
            >
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-lg font-bold text-slate-900">{x.annee}</span>
                  {x.actif && <Badge color="#10b981">Actif</Badge>}
                </div>
                <div className="flex items-center gap-1.5">
                  {!x.actif && (
                    <Button variant="subtle" size="sm" onClick={() => updateEx(x.id, { actif: true })}>
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Activer
                    </Button>
                  )}
                  {!x.actif && (
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={async () => {
                        await api.deleteExercice(x.id);
                        await reloadExercices();
                        toast.success(`Exercice ${x.annee} supprimé`);
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5 text-rose-600" />
                    </Button>
                  )}
                </div>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <div>
                  <span className="label">Clôture (G)</span>
                  <DatePicker
                    size="sm"
                    clearable={false}
                    value={x.dateCloture}
                    onChange={(v) => v && updateEx(x.id, { dateCloture: v })}
                  />
                </div>
                <div>
                  <span className="label">AUJOURDHUI (H)</span>
                  <DatePicker
                    size="sm"
                    clearable={false}
                    value={x.dateReference}
                    onChange={(v) => v && updateEx(x.id, { dateReference: v })}
                  />
                </div>
                <div>
                  <span className="label">DATE D EXERC (I)</span>
                  <DatePicker
                    size="sm"
                    clearable={false}
                    value={x.dateExercice}
                    onChange={(v) => v && updateEx(x.id, { dateExercice: v })}
                  />
                </div>
              </div>
              <div className="mt-2 text-[10px] text-slate-500">
                Période : {fmtDate(x.dateReference)} → {fmtDate(x.dateExercice)}
              </div>
            </motion.div>
          ))}
        </div>
      </Card>

      {/* Services & Fonctions */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Services */}
        <Card className="p-5">
          <div className="mb-4 flex items-center gap-2.5">
            <Building2 className="h-5 w-5 text-blue-600" />
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Services ({departements.length})</h2>
              <p className="text-xs text-slate-500">Proposés dans le menu déroulant intelligent de la colonne Service</p>
            </div>
          </div>

          <form onSubmit={addService} className="mb-4 space-y-2.5">
            <div className="flex gap-2">
              <input
                value={newService}
                onChange={(e) => setNewService(e.target.value)}
                placeholder="Nom du service…"
                className="input h-9 text-xs"
              />
              <Button type="submit" size="sm">
                <Plus className="h-3.5 w-3.5" />
                Ajouter
              </Button>
            </div>
            <div className="flex items-center gap-1.5">
              {COLORS.map((c) => (
                <button
                  type="button"
                  key={c}
                  onClick={() => setNewColor(c)}
                  className={cn("h-5 w-5 rounded-full transition", newColor === c && "scale-110 ring-2 ring-white")}
                  style={{ background: c }}
                />
              ))}
            </div>
          </form>

          <div className="max-h-72 space-y-1.5 overflow-y-auto pr-1">
            {departements.map((d) => (
              <div
                key={d.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-blue-900/[0.06] bg-blue-950/[0.02] px-3 py-2"
              >
                <Badge color={d.couleur}>{d.nom}</Badge>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[11px] text-slate-500">{d.usage} pers.</span>
                  <button
                    onClick={() => delService(d.id)}
                    disabled={d.usage > 0}
                    title={d.usage > 0 ? "Utilisé par des collaborateurs" : "Supprimer"}
                    className="rounded-lg p-1 text-slate-500 transition hover:bg-rose-500/15 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-30"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* Fonctions / Pilotes */}
        <Card className="p-5">
          <div className="mb-4 flex items-center gap-2.5">
            <Briefcase className="h-5 w-5 text-amber-600" />
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Fonctions & Pilotes ({fonctions.length})</h2>
              <p className="text-xs text-slate-500">Ex : Pilote CA, Pilote Technique, Superviseur, Chef de projet…</p>
            </div>
          </div>

          <form onSubmit={addFonction} className="mb-4 flex gap-2">
            <input
              value={newFonction}
              onChange={(e) => setNewFonction(e.target.value)}
              placeholder="Nouvelle fonction / pilote…"
              className="input h-9 text-xs"
            />
            <Button type="submit" size="sm">
              <Plus className="h-3.5 w-3.5" />
              Ajouter
            </Button>
          </form>

          <div className="max-h-80 space-y-1.5 overflow-y-auto pr-1">
            {fonctions.map((f) => (
              <div
                key={f.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-blue-900/[0.06] bg-blue-950/[0.02] px-3 py-2 text-xs"
              >
                <span className="font-medium text-slate-700">{f.nom}</span>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[11px] text-slate-500">{f.usage} pers.</span>
                  <button
                    onClick={() => delFonction(f.id)}
                    disabled={f.usage > 0}
                    title={f.usage > 0 ? "Utilisée par des collaborateurs" : "Supprimer"}
                    className="rounded-lg p-1 text-slate-500 transition hover:bg-rose-500/15 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-30"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
