# État de Congé — KYNTUS NETWORK MOROCCO BRANCH

Application complète **Spring Boot 3 (Java)** + **Next.js 15 (React / Tailwind CSS / Framer Motion / Recharts)** reproduisant les **31 colonnes** et **toutes les formules exactes** du fichier Excel d'état de congé, avec interface interactive, cellules intelligentes (menus déroulants avec recherche et création à la volée pour les collaborateurs, services et fonctions/pilotes), espace personnel et tableau de bord analytique.

## Architecture

- `backend/` — API REST Spring Boot 3.3 + JPA (base H2 fichier embarquée, profil `postgres` prêt) + import/export `.xlsx` via Apache POI avec formules Excel natives.
- `frontend/` — Interface Next.js 15 avec proxy `/api/*` vers `http://localhost:8090`.

## Démarrage rapide

### 1. Lancer le backend Spring Boot (port 8090)
```bash
cd backend
.\mvnw.cmd spring-boot:run
```
> Sur Linux/macOS : `./mvnw spring-boot:run`
> Pour PostgreSQL : `.\mvnw.cmd spring-boot:run -Dspring-boot.run.profiles=postgres`

### 2. Lancer le frontend Next.js (port 3000)
```bash
cd frontend
npm install
npm run dev
```
Puis ouvrir **http://localhost:3000**.

## Formules Excel reproduites à l'identique
| Colonne | Libellé | Formule |
|---|---|---|
| J | `NB MOIS 2025` | `=DATEDIF(DATE_EMB, TODAY(), "m")` |
| K | `NB MOIS` | `=ROUNDDOWN((AUJOURDHUI - DATE_EMB)/30, 0)` |
| L | `ANCIEN DEC` | `=(AUJOURDHUI - DATE_ANCIEN)/360` |
| M | `NR ANN REEL` | `=(AUJOURDHUI - DATE_EMB)/365` |
| N | `NR MOIS` | `=DATEDIF(AUJOURDHUI, DATE_EXERC+1, "y") & "ans" & DATEDIF(..., "ym") & "mois"` |
| O | `NR MOIS` | `=DATEDIF(AUJOURDHUI, TODAY(), "m")` |
| P | `DROIT 2026` | `=O * 1.5` |
| Q | `ANCIEN` | `=IF(L<5,0,IF(L<11,1.5,IF(L<16,3,IF(L<21,4.5,IF(L<26,6)))))` |
| R | `RELIQUAT 2025` | `=1.5 * J - 3.5` |
| S–AD | `JAN`..`DÉC` | Jours pris par mois (édition directe) |
| AE | `BANQUE DE CONGE` | `=(R + Q) - SOMME(JAN:DÉC)` |
