"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import type { Employee, Exercice, Ref } from "@/lib/types";

type Store = {
  exercices: Exercice[];
  exercice: Exercice | null;
  setExerciceId: (id: number) => void;
  employees: Employee[];
  departements: Ref[];
  fonctions: Ref[];
  loading: boolean;
  online: boolean;
  reloadRefs: () => Promise<void>;
  reloadEmployees: () => Promise<void>;
  reloadExercices: () => Promise<void>;
  /** compteur incrémenté à chaque changement global (pour que les pages se rafraîchissent) */
  version: number;
  bump: () => void;
};

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [exercices, setExercices] = useState<Exercice[]>([]);
  const [exerciceId, setExerciceIdState] = useState<number | null>(null);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [departements, setDepartements] = useState<Ref[]>([]);
  const [fonctions, setFonctions] = useState<Ref[]>([]);
  const [loading, setLoading] = useState(true);
  const [online, setOnline] = useState(true);
  const [version, setVersion] = useState(0);

  const reloadExercices = useCallback(async () => {
    const xs = await api.exercices();
    setExercices(xs);
    setExerciceIdState((cur) => {
      if (cur && xs.some((x) => x.id === cur)) return cur;
      const saved = Number(typeof window !== "undefined" ? localStorage.getItem("exerciceId") : 0);
      if (saved && xs.some((x) => x.id === saved)) return saved;
      return (xs.find((x) => x.actif) ?? xs[0])?.id ?? null;
    });
  }, []);

  const reloadEmployees = useCallback(async () => setEmployees(await api.employees()), []);

  const reloadRefs = useCallback(async () => {
    const [d, f] = await Promise.all([api.departements(), api.fonctions()]);
    setDepartements(d);
    setFonctions(f);
  }, []);

  useEffect(() => {
    (async () => {
      try {
        await Promise.all([reloadExercices(), reloadEmployees(), reloadRefs()]);
        setOnline(true);
      } catch (e) {
        setOnline(false);
        toast.error((e as Error).message);
      } finally {
        setLoading(false);
      }
    })();
  }, [reloadExercices, reloadEmployees, reloadRefs]);

  const setExerciceId = useCallback((id: number) => {
    setExerciceIdState(id);
    localStorage.setItem("exerciceId", String(id));
  }, []);

  const value = useMemo<Store>(
    () => ({
      exercices,
      exercice: exercices.find((x) => x.id === exerciceId) ?? null,
      setExerciceId,
      employees,
      departements,
      fonctions,
      loading,
      online,
      reloadRefs,
      reloadEmployees,
      reloadExercices,
      version,
      bump: () => setVersion((v) => v + 1),
    }),
    [exercices, exerciceId, setExerciceId, employees, departements, fonctions, loading, online, reloadRefs, reloadEmployees, reloadExercices, version],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const c = useContext(Ctx);
  if (!c) throw new Error("StoreProvider manquant");
  return c;
}
