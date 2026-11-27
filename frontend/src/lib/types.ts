export type Ref = { id: number; nom: string; couleur?: string | null; usage: number };

export type Employee = {
  id: number;
  matricule: string;
  nomPrenom: string;
  departementId: number | null;
  departement: string | null;
  departementCouleur: string | null;
  fonctionId: number | null;
  fonction: string | null;
  dateAnciennete: string | null;
  dateEmbauche: string | null;
  email: string | null;
  telephone: string | null;
  actif: boolean;
};

export type EmployeeInput = {
  matricule?: string;
  nomPrenom: string;
  departementId?: number | null;
  departementNom?: string | null;
  fonctionId?: number | null;
  fonctionNom?: string | null;
  dateAnciennete?: string | null;
  dateEmbauche?: string | null;
  email?: string | null;
  telephone?: string | null;
  actif?: boolean;
};

export type Exercice = {
  id: number;
  annee: number;
  dateCloture: string | null;
  dateReference: string | null;
  dateExercice: string | null;
  actif: boolean;
};

export type Calc = {
  nbMois2025: number | null;
  nbMois: number | null;
  ancienDec: number | null;
  nrAnnReel: number | null;
  nrMoisLabel: string | null;
  nrMois: number | null;
  droit: number | null;
  ancien: number | null;
  reliquat: number | null;
  totalPris: number;
  banque: number | null;
};

export type CongeRow = {
  id: number;
  exerciceId: number;
  employee: Employee;
  mois: number[];
  note: string | null;
  calc: Calc;
};

export type MiniRow = {
  id: number;
  matricule: string;
  nomPrenom: string;
  fonction: string | null;
  service: string | null;
  couleur: string | null;
  banque: number | null;
  pris: number;
};

export type Dashboard = {
  exercice: Exercice;
  kpis: {
    effectif: number;
    lignes: number;
    totalPris: number;
    totalBanque: number;
    totalDroit: number;
    totalReliquat: number;
    totalAncien: number;
    moyenneBanque: number;
    ancienneteMoyenne: number;
    soldesNegatifs: number;
    tauxConsommation: number;
  };
  parMois: { mois: string; jours: number }[];
  parService: { service: string; couleur: string; effectif: number; pris: number; banque: number }[];
  parFonction: { fonction: string; effectif: number }[];
  anciennete: { tranche: string; effectif: number }[];
  topBanque: MiniRow[];
  soldesFaibles: MiniRow[];
};

export type PersonnelImportResult = {
  dryRun: boolean;
  lignes: number;
  crees: number;
  misAJour: number;
  colonnes: Record<string, string>;
  erreurs: { ligne: number; message: string }[];
  apercu: {
    ligne: number;
    statut: "nouveau" | "maj";
    matricule: string;
    nomPrenom: string;
    service: string | null;
    fonction: string | null;
    dateAnciennete: string | null;
    dateEmbauche: string | null;
    totalPris: number | null;
  }[];
  exerciceAnnee: number | null;
};
