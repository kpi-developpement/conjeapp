"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  Briefcase,
  Building2,
  Calendar,
  Edit3,
  LayoutGrid,
  List,
  Mail,
  Phone,
  Plus,
  Search,
  Trash2,
  UserCheck,
  UploadCloud,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import React, { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Combobox, Highlight } from "@/components/Combobox";
import { DatePicker } from "@/components/DatePicker";
import { PilotImportModal } from "@/components/PilotImportModal";
import { useStore } from "@/components/store";
import { AnimatedNumber, Avatar, Badge, Button, Card, Field, Modal, PageHeader, Skeleton, Tilt } from "@/components/ui";
import { api } from "@/lib/api";
import type { Employee, EmployeeInput, Ref } from "@/lib/types";
import { cn, fmtDate, fmtNum, normalize, yearsSince } from "@/lib/utils";

type FormState = {
  matricule: string;
  nomPrenom: string;
  departementId: number | null;
  departementNom: string | null;
  fonctionId: number | null;
  fonctionNom: string | null;
  dateAnciennete: string;
  dateEmbauche: string;
  email: string;
  telephone: string;
  actif: boolean;
  addToExercice: boolean;
};

const emptyForm = (mat = ""): FormState => ({
  matricule: mat,
  nomPrenom: "",
  departementId: null,
  departementNom: null,
  fonctionId: null,
  fonctionNom: null,
  dateAnciennete: "",
  dateEmbauche: "",
  email: "",
  telephone: "",
  actif: true,
  addToExercice: true,
});

export default function PersonnelPage() {
  const { employees, departements, fonctions, exercice, reloadEmployees, reloadRefs, loading, bump } = useStore();
  const [search, setSearch] = useState("");
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("q");
    if (q) setSearch(q);
  }, []);
  const [filterService, setFilterService] = useState<number | null>(null);
  const [filterFonction, setFilterFonction] = useState<number | null>(null);
  const [view, setView] = useState<"grid" | "list">("grid");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Employee | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm());
  const [saving, setSaving] = useState(false);

  const [importOpen, setImportOpen] = useState(false);
  const [droppedFile, setDroppedFile] = useState<File | null>(null);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm(""));
    setModalOpen(true);
    api
      .nextMatricule()
      .then(({ matricule }) => setForm((f) => (f.matricule ? f : { ...f, matricule })))
      .catch(() => {});
  };

  const openEdit = (e: Employee) => {
    setEditing(e);
    setForm({
      matricule: e.matricule,
      nomPrenom: e.nomPrenom,
      departementId: e.departementId,
      departementNom: null,
      fonctionId: e.fonctionId,
      fonctionNom: null,
      dateAnciennete: e.dateAnciennete ?? "",
      dateEmbauche: e.dateEmbauche ?? "",
      email: e.email ?? "",
      telephone: e.telephone ?? "",
      actif: e.actif,
      addToExercice: false,
    });
    setModalOpen(true);
  };

  const onSubmit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!form.nomPrenom.trim()) {
      toast.error("Le nom et prénom est obligatoire");
      return;
    }
    setSaving(true);
    try {
      const payload: EmployeeInput = {
        matricule: form.matricule.trim() || undefined,
        nomPrenom: form.nomPrenom.trim(),
        departementId: form.departementId,
        departementNom: form.departementId ? null : form.departementNom,
        fonctionId: form.fonctionId,
        fonctionNom: form.fonctionId ? null : form.fonctionNom,
        dateAnciennete: form.dateAnciennete || null,
        dateEmbauche: form.dateEmbauche || null,
        email: form.email.trim() || null,
        telephone: form.telephone.trim() || null,
        actif: form.actif,
      };

      if (editing) {
        await api.updateEmployee(editing.id, payload);
        toast.success(`${form.nomPrenom.toUpperCase()} mis à jour`);
      } else {
        const created = await api.createEmployee(payload);
        if (form.addToExercice && exercice) {
          try {
            await api.addConge(created.id, exercice.id);
          } catch {}
        }
        toast.success(`${created.nomPrenom} ajouté à la société`);
      }
      await Promise.all([reloadEmployees(), reloadRefs()]);
      bump();
      setModalOpen(false);
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const onDelete = async (e: Employee) => {
    if (!confirm(`Supprimer ${e.nomPrenom} (${e.matricule}) et ses lignes de congé ?`)) return;
    try {
      await api.deleteEmployee(e.id);
      await Promise.all([reloadEmployees(), reloadRefs()]);
      bump();
      toast.success(`${e.nomPrenom} supprimé`);
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  const filtered = useMemo(() => {
    const q = normalize(search.trim());
    return employees.filter((e) => {
      if (filterService && e.departementId !== filterService) return false;
      if (filterFonction && e.fonctionId !== filterFonction) return false;
      if (!q) return true;
      return q
        .split(/\s+/)
        .every((t) =>
          normalize(`${e.matricule} ${e.nomPrenom} ${e.departement ?? ""} ${e.fonction ?? ""} ${e.email ?? ""}`).includes(t),
        );
    });
  }, [employees, search, filterService, filterFonction]);

  const actifs = employees.filter((e) => e.actif).length;

  return (
    <div
      className="space-y-6"
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes("Files")) e.preventDefault();
      }}
      onDrop={(e) => {
        const f = e.dataTransfer.files?.[0];
        if (!f) return;
        e.preventDefault();
        setDroppedFile(f);
        setImportOpen(true);
      }}
    >
      <PageHeader
        title="Espace Personnel"
        subtitle="Gérez les collaborateurs de la société, leurs services, fonctions/pilotes et dates d'ancienneté"
        icon={<Users className="h-6 w-6" />}
        actions={
          <>
            <div className="flex rounded-xl border border-blue-900/10 bg-blue-950/[0.03] p-0.5">
              <button
                onClick={() => setView("grid")}
                className={cn("rounded-lg p-1.5 transition", view === "grid" ? "bg-blue-500/25 text-slate-900" : "text-slate-500 hover:text-slate-900")}
                title="Vue cartes"
              >
                <LayoutGrid className="h-4 w-4" />
              </button>
              <button
                onClick={() => setView("list")}
                className={cn("rounded-lg p-1.5 transition", view === "list" ? "bg-blue-500/25 text-slate-900" : "text-slate-500 hover:text-slate-900")}
                title="Vue liste"
              >
                <List className="h-4 w-4" />
              </button>
            </div>
            <Button variant="outline" size="sm" onClick={() => { setDroppedFile(null); setImportOpen(true); }}>
              <UploadCloud className="h-4 w-4 text-blue-600" />
              Injecter un fichier
            </Button>
            <Button size="sm" onClick={openCreate} className="glow-btn">
              <UserPlus className="h-4 w-4" />
              Nouveau collaborateur
            </Button>
          </>
        }
      />

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: "Total personnel", value: employees.length, icon: Users, color: "text-blue-600" },
          { label: "Collaborateurs actifs", value: actifs, icon: UserCheck, color: "text-emerald-600" },
          { label: "Services", value: departements.length, icon: Building2, color: "text-sky-600" },
          { label: "Fonctions / Pilotes", value: fonctions.length, icon: Briefcase, color: "text-amber-600" },
        ].map((s, i) => {
          const Icon = s.icon;
          return (
            <motion.div key={s.label} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
              <Card className="flex items-center justify-between p-4">
                <div>
                  <div className="text-[11px] font-medium uppercase tracking-wider text-slate-500">{s.label}</div>
                  <div className={cn("mt-1 font-mono text-2xl font-semibold", s.color)}>
                    <AnimatedNumber value={s.value} />
                  </div>
                </div>
                <div className="grid h-10 w-10 place-items-center rounded-xl bg-blue-950/[0.04] text-slate-600 ring-1 ring-blue-900/[0.08]">
                  <Icon className="h-5 w-5" />
                </div>
              </Card>
            </motion.div>
          );
        })}
      </div>

      {/* Filters */}
      <Card className="p-3" spotlight={false}>
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-blue-600/70" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher par nom, matricule, email, fonction…"
              className="input h-9 pl-9 text-xs"
            />
          </div>
          <div className="w-56">
            <Combobox<Ref>
              items={departements}
              value={filterService}
              getKey={(d) => d.id}
              getLabel={(d) => d.nom}
              placeholder="Tous les services"
              onSelect={(d) => setFilterService((c) => (c === d.id ? null : d.id))}
            />
          </div>
          <div className="w-52">
            <Combobox<Ref>
              items={fonctions}
              value={filterFonction}
              getKey={(f) => f.id}
              getLabel={(f) => f.nom}
              placeholder="Toutes fonctions"
              onSelect={(f) => setFilterFonction((c) => (c === f.id ? null : f.id))}
            />
          </div>
          {(search || filterService || filterFonction) && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setSearch("");
                setFilterService(null);
                setFilterFonction(null);
              }}
            >
              <X className="h-3.5 w-3.5" />
              Effacer
            </Button>
          )}
        </div>
      </Card>

      {/* Content */}
      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-44" />
          ))}
        </div>
      ) : view === "grid" ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          <AnimatePresence>
            {filtered.map((emp) => {
              const yrs = yearsSince(emp.dateAnciennete ?? emp.dateEmbauche);
              return (
                <motion.div
                  key={emp.id}
                  layout
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.94 }}
                  transition={{ duration: 0.2 }}
                >
                  <Tilt max={4}>
                    <Card className="group flex h-full flex-col justify-between p-4">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-3">
                            <Avatar name={emp.nomPrenom} size={42} />
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="font-mono text-[11px] text-blue-600">{emp.matricule}</span>
                                {!emp.actif && (
                                  <span className="rounded bg-rose-500/20 px-1.5 py-0.5 text-[9px] text-rose-600">Inactif</span>
                                )}
                              </div>
                              <h3 className="truncate text-sm font-semibold text-slate-900">{emp.nomPrenom}</h3>
                            </div>
                          </div>
                          <div className="flex items-center gap-1 opacity-0 transition group-hover:opacity-100">
                            <button
                              onClick={() => openEdit(emp)}
                              className="rounded-lg p-1.5 text-slate-500 hover:bg-blue-950/10 hover:text-slate-900"
                              title="Modifier"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              onClick={() => onDelete(emp)}
                              className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-500/15 hover:text-rose-600"
                              title="Supprimer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {emp.departement && <Badge color={emp.departementCouleur}>{emp.departement}</Badge>}
                          {emp.fonction && <Badge color="#0ea5e9">{emp.fonction}</Badge>}
                        </div>
                      </div>

                      <div className="mt-4 space-y-1.5 border-t border-blue-900/[0.06] pt-3 text-[11px] text-slate-500">
                        <div className="flex items-center justify-between">
                          <span className="inline-flex items-center gap-1.5">
                            <Calendar className="h-3 w-3 text-blue-600" />
                            Emb. {fmtDate(emp.dateEmbauche)}
                          </span>
                          {yrs != null && <span className="font-mono text-slate-600">{fmtNum(yrs, 1)} ans</span>}
                        </div>
                        {emp.email && (
                          <div className="flex items-center gap-1.5 truncate">
                            <Mail className="h-3 w-3 shrink-0 text-slate-500" />
                            <span className="truncate">{emp.email}</span>
                          </div>
                        )}
                        {emp.telephone && (
                          <div className="flex items-center gap-1.5">
                            <Phone className="h-3 w-3 shrink-0 text-slate-500" />
                            <span>{emp.telephone}</span>
                          </div>
                        )}
                      </div>
                    </Card>
                  </Tilt>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      ) : (
        <Card className="overflow-hidden" spotlight={false}>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-blue-900/10 bg-white text-[10px] uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">MAT</th>
                  <th className="px-4 py-3">Collaborateur</th>
                  <th className="px-4 py-3">Service</th>
                  <th className="px-4 py-3">Fonction</th>
                  <th className="px-4 py-3">Date Ancien</th>
                  <th className="px-4 py-3">Date Emb</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-blue-900/[0.05]">
                {filtered.map((emp) => (
                  <tr key={emp.id} className="transition hover:bg-blue-500/[0.05]">
                    <td className="px-4 py-2.5 font-mono text-blue-600">{emp.matricule}</td>
                    <td className="px-4 py-2.5">
                      <div className="flex items-center gap-2.5">
                        <Avatar name={emp.nomPrenom} size={28} />
                        <div>
                          <div className="font-medium text-slate-900">{emp.nomPrenom}</div>
                          {emp.email && <div className="text-[10px] text-slate-500">{emp.email}</div>}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-2.5">
                      {emp.departement ? <Badge color={emp.departementCouleur}>{emp.departement}</Badge> : "—"}
                    </td>
                    <td className="px-4 py-2.5 text-slate-700">{emp.fonction ?? "—"}</td>
                    <td className="px-4 py-2.5 font-mono text-slate-500">{fmtDate(emp.dateAnciennete)}</td>
                    <td className="px-4 py-2.5 font-mono text-slate-500">{fmtDate(emp.dateEmbauche)}</td>
                    <td className="px-4 py-2.5 text-right">
                      <div className="inline-flex gap-1">
                        <Button variant="ghost" size="icon" onClick={() => openEdit(emp)}>
                          <Edit3 className="h-3.5 w-3.5" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => onDelete(emp)} className="hover:text-rose-600">
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Modal Create / Edit */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Modifier ${editing.nomPrenom}` : "Nouveau collaborateur"}
        subtitle="Les services et fonctions peuvent être sélectionnés ou créés directement"
        width={600}
        icon={<UserPlus className="h-5 w-5" />}
      >
        <form onSubmit={onSubmit} className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <Field label="Matricule (MAT)">
              <input
                value={form.matricule}
                onChange={(e) => setForm((f) => ({ ...f, matricule: e.target.value }))}
                placeholder="000014"
                className="input font-mono"
              />
            </Field>
            <Field label="Nom & Prénom *" className="col-span-2">
              <input
                required
                value={form.nomPrenom}
                onChange={(e) => setForm((f) => ({ ...f, nomPrenom: e.target.value }))}
                placeholder="EX : MEACH HALA"
                className="input uppercase"
              />
            </Field>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <span className="label">Service</span>
              <Combobox<Ref>
                items={departements}
                value={form.departementId}
                getKey={(d) => d.id}
                getLabel={(d) => d.nom}
                placeholder={form.departementNom ?? "Choisir ou créer un service…"}
                searchPlaceholder="Rechercher ou créer…"
                onSelect={(d) => setForm((f) => ({ ...f, departementId: d.id, departementNom: null }))}
                onCreate={(nom) => setForm((f) => ({ ...f, departementId: null, departementNom: nom }))}
                renderItem={(d, { query }) => (
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full" style={{ background: d.couleur ?? "#2f6bff" }} />
                    <span className="truncate text-xs"><Highlight text={d.nom} query={query} /></span>
                  </div>
                )}
              />
            </div>

            <div>
              <span className="label">Fonction / Pilote</span>
              <Combobox<Ref>
                items={fonctions}
                value={form.fonctionId}
                getKey={(f) => f.id}
                getLabel={(f) => f.nom}
                placeholder={form.fonctionNom ?? "Ex : Pilote CA, Superviseur…"}
                searchPlaceholder="Rechercher ou créer…"
                onSelect={(fn) => setForm((f) => ({ ...f, fonctionId: fn.id, fonctionNom: null }))}
                onCreate={(nom) => setForm((f) => ({ ...f, fonctionId: null, fonctionNom: nom }))}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <span className="label">Date d&apos;ancienneté (DATE ANCIEN)</span>
              <DatePicker
                value={form.dateAnciennete || null}
                onChange={(v) => setForm((f) => ({ ...f, dateAnciennete: v ?? "", dateEmbauche: f.dateEmbauche || (v ?? "") }))}
              />
            </div>
            <div>
              <span className="label">Date d&apos;embauche (DATE EMB)</span>
              <DatePicker
                value={form.dateEmbauche || null}
                onChange={(v) => setForm((f) => ({ ...f, dateEmbauche: v ?? "", dateAnciennete: f.dateAnciennete || (v ?? "") }))}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Email">
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                placeholder="prenom.nom@kyntus.ma"
                className="input"
              />
            </Field>
            <Field label="Téléphone">
              <input
                value={form.telephone}
                onChange={(e) => setForm((f) => ({ ...f, telephone: e.target.value }))}
                placeholder="+212 6 ..."
                className="input"
              />
            </Field>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-blue-900/[0.07] bg-blue-950/[0.02] px-4 py-3 text-xs">
            <label className="flex cursor-pointer items-center gap-2 text-slate-600">
              <input
                type="checkbox"
                checked={form.actif}
                onChange={(e) => setForm((f) => ({ ...f, actif: e.target.checked }))}
                className="accent-blue-500"
              />
              Collaborateur actif
            </label>
            {!editing && exercice && (
              <label className="flex cursor-pointer items-center gap-2 text-blue-600">
                <input
                  type="checkbox"
                  checked={form.addToExercice}
                  onChange={(e) => setForm((f) => ({ ...f, addToExercice: e.target.checked }))}
                  className="accent-blue-500"
                />
                Ajouter automatiquement à l&apos;état {exercice.annee}
              </label>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>
              Annuler
            </Button>
            <Button type="submit" loading={saving}>
              <Plus className="h-4 w-4" />
              {editing ? "Enregistrer" : "Créer le collaborateur"}
            </Button>
          </div>
        </form>
      </Modal>
      <PilotImportModal
        open={importOpen}
        onClose={() => {
          setImportOpen(false);
          setDroppedFile(null);
        }}
        initialFile={droppedFile}
      />
    </div>
  );
}
