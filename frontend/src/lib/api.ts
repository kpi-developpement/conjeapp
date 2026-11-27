import type { CongeRow, Dashboard, Employee, EmployeeInput, Exercice, PersonnelImportResult, Ref } from "./types";

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      ...init,
      headers: init?.body instanceof FormData ? init?.headers : { "Content-Type": "application/json", ...init?.headers },
      cache: "no-store",
    });
  } catch {
    throw new ApiError(0, "Serveur injoignable — le backend Spring Boot est-il démarré ?");
  }
  const isJson = (res.headers.get("content-type") ?? "").includes("application/json");
  if (!res.ok && !isJson && (res.status === 404 || res.status >= 500)) {
    throw new ApiError(res.status, "Le serveur Spring Boot ne répond pas (port 8090). Lancez start-backend.bat puis réessayez.");
  }
  if (!res.ok) {
    let msg = `Erreur ${res.status}`;
    try {
      const j = await res.json();
      if (j?.message) msg = j.message;
    } catch {}
    if (res.status === 500 && msg === "Erreur 500") msg = "Serveur injoignable ou erreur interne";
    throw new ApiError(res.status, msg);
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}

const json = (body: unknown) => JSON.stringify(body);

export const api = {
  // Référentiels
  departements: () => req<Ref[]>("/departements"),
  createDepartement: (nom: string, couleur?: string) => req<Ref>("/departements", { method: "POST", body: json({ nom, couleur }) }),
  updateDepartement: (id: number, nom?: string, couleur?: string) =>
    req<Ref>(`/departements/${id}`, { method: "PUT", body: json({ nom, couleur }) }),
  deleteDepartement: (id: number) => req<void>(`/departements/${id}`, { method: "DELETE" }),

  fonctions: () => req<Ref[]>("/fonctions"),
  createFonction: (nom: string) => req<Ref>("/fonctions", { method: "POST", body: json({ nom }) }),
  updateFonction: (id: number, nom: string) => req<Ref>(`/fonctions/${id}`, { method: "PUT", body: json({ nom }) }),
  deleteFonction: (id: number) => req<void>(`/fonctions/${id}`, { method: "DELETE" }),

  exercices: () => req<Exercice[]>("/exercices"),
  createExercice: (x: Partial<Exercice>) => req<Exercice>("/exercices", { method: "POST", body: json(x) }),
  updateExercice: (id: number, x: Partial<Exercice>) => req<Exercice>(`/exercices/${id}`, { method: "PUT", body: json(x) }),
  deleteExercice: (id: number) => req<void>(`/exercices/${id}`, { method: "DELETE" }),

  // Personnel
  employees: () => req<Employee[]>("/employees"),
  nextMatricule: () => req<{ matricule: string }>("/employees/next-matricule"),
  createEmployee: (e: EmployeeInput) => req<Employee>("/employees", { method: "POST", body: json(e) }),
  updateEmployee: (id: number, e: EmployeeInput) => req<Employee>(`/employees/${id}`, { method: "PUT", body: json(e) }),
  deleteEmployee: (id: number) => req<void>(`/employees/${id}`, { method: "DELETE" }),

  // Etat de congé
  conges: (exerciceId?: number) => req<CongeRow[]>(`/conges${exerciceId ? `?exerciceId=${exerciceId}` : ""}`),
  addConge: (employeeId: number, exerciceId: number) =>
    req<CongeRow>("/conges", { method: "POST", body: json({ employeeId, exerciceId }) }),
  addAllConges: (exerciceId: number) => req<{ ajoutes: number }>(`/conges/add-all?exerciceId=${exerciceId}`, { method: "POST" }),
  updateConge: (id: number, body: { employeeId?: number; mois?: number[]; note?: string }) =>
    req<CongeRow>(`/conges/${id}`, { method: "PUT", body: json(body) }),
  patchMois: (id: number, index: number, value: number) =>
    req<CongeRow>(`/conges/${id}/mois/${index}`, { method: "PATCH", body: json({ value }) }),
  deleteConge: (id: number) => req<void>(`/conges/${id}`, { method: "DELETE" }),

  dashboard: (exerciceId?: number) => req<Dashboard>(`/dashboard${exerciceId ? `?exerciceId=${exerciceId}` : ""}`),

  importExcel: (file: File, exerciceId?: number, replace = false) => {
    const fd = new FormData();
    fd.append("file", file);
    const params = new URLSearchParams();
    if (exerciceId) params.set("exerciceId", String(exerciceId));
    if (replace) params.set("replace", "true");
    const qs = params.toString();
    return req<{
      lignes: number;
      crees: number;
      misAJour: number;
      exerciceId: number | null;
      exerciceAnnee: number | null;
      apercu: { matricule: string; nomPrenom: string; service: string; fonction: string; totalPris: number }[];
    }>(`/excel/import${qs ? `?${qs}` : ""}`, { method: "POST", body: fd });
  },
  importPersonnel: (file: File, opts: { dryRun: boolean; addToExercice: boolean; exerciceId?: number }) => {
    const fd = new FormData();
    fd.append("file", file);
    const params = new URLSearchParams({ dryRun: String(opts.dryRun), addToExercice: String(opts.addToExercice) });
    if (opts.exerciceId) params.set("exerciceId", String(opts.exerciceId));
    return req<PersonnelImportResult>(`/employees/import?${params}`, { method: "POST", body: fd });
  },
  personnelTemplateUrl: () => "/api/employees/template",
  exportUrl: (exerciceId?: number) => `/api/excel/export${exerciceId ? `?exerciceId=${exerciceId}` : ""}`,
};

/** Convertit un employé en payload d'update (pour modifier un seul champ). */
export function toInput(e: Employee, patch: Partial<EmployeeInput> = {}): EmployeeInput {
  return {
    matricule: e.matricule,
    nomPrenom: e.nomPrenom,
    departementId: e.departementId,
    fonctionId: e.fonctionId,
    dateAnciennete: e.dateAnciennete,
    dateEmbauche: e.dateEmbauche,
    email: e.email,
    telephone: e.telephone,
    actif: e.actif,
    ...patch,
  };
}
