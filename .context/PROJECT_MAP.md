# Project: congeapp
_llm_extractor v3.0 · 2026-11-27 13:56 · 36 files · ~13,677 tokens_

> **How to read:** comments and import/using/package lines are stripped; files marked `[sig]` show signatures only: `{ … }` / `...` = body omitted; `[omitted]` = exists in the project but left out (token budget); `***` = redacted secret.

## Overview
**Stack:** Next.js 15, React 19, Tailwind, TypeScript, Framer Motion
**Files:** java 25, tsx 14, ts 5, yaml 4, md 2, dockerfile 2, json 2, xml 1, js 1, css 1
**Manifests:**
- `frontend/package.json` — scripts: dev=`next dev -p 3000` | build=`next build` | start=`next start -p 3000` | lint=`next lint` | typecheck=`tsc --noEmit` · deps: clsx@2.1.1, framer-motion@11.18.2, geist@1.3.1, lucide-react@0.468.0, next@15.5.4, react@19.1.1, react-dom@19.1.1, recharts@2.15.4, sonner@1.7.4, tailwind-merge@2.6.0 · devDeps: @tailwindcss/postcss, @types/node, @types/react, @types/react-dom, tailwindcss, typescript

### API endpoints
- **CongeController**: GET /api/conges (rows) · POST /api/conges (create) · POST /api/conges/add-all (addAll) · PUT /api/conges/{id} (update) · PATCH /api/conges/{id}/mois/{index} (patchMois) · DELETE /api/conges/{id} (delete) · GET /api/dashboard (dashboard) · GET /api/excel/export (export) · POST /api/excel/import (importFile)
- **EmployeeController**: POST /api/employees/import (importFile) · GET /api/employees/template (template) · GET /api/employees (all) · GET /api/employees/next-matricule (nextMatricule) · GET /api/employees/{id} (get) · POST /api/employees (create) · PUT /api/employees/{id} (update) · DELETE /api/employees/{id} (delete)
- **ReferenceController**: GET /api/departements (departements) · POST /api/departements (createDepartement) · PUT /api/departements/{id} (updateDepartement) · DELETE /api/departements/{id} (deleteDepartement) · GET /api/fonctions (fonctions) · POST /api/fonctions (createFonction) · PUT /api/fonctions/{id} (updateFonction) · DELETE /api/fonctions/{id} (deleteFonction) · GET /api/exercices (exercices) · POST /api/exercices (createExercice) · PUT /api/exercices/{id} (updateExercice) · DELETE /api/exercices/{id} (deleteExercice)

### Front routes
- pages: `/` · `/dashboard` · `/parametres` · `/personnel`

### Data models
CongeRecord, Departement, Employee, Exercice, Fonction

## Structure
```
congeapp/
  .github/workflows/
    ai-context-map.yml
  backend/
    src/
      main/
        java/ma/kyntus/conge/
          config/
            DataSeeder.java [sig]
            WebConfig.java [sig]
          domain/
            CongeRecord.java [sig]
            Departement.java
            Employee.java [sig]
            Exercice.java [sig]
            Fonction.java
          repository/
            CongeRecordRepository.java
            DepartementRepository.java
            EmployeeRepository.java
            ExerciceRepository.java
            FonctionRepository.java
          service/
            CongeCalculator.java [sig]
            CongeService.java [sig]
            EmployeeService.java [sig]
            ExcelService.java [sig]
            PersonnelImportService.java [sig]
            ReferenceService.java [sig]
          web/
            dto/
              Dtos.java [sig]
            CongeController.java [sig]
            EmployeeController.java [sig]
            ReferenceController.java [sig]
            ApiErrors.java [omitted]
          CongeApplication.java
        resources/
          application.yml
          application-postgres.yml [omitted]
      test/java/ma/kyntus/conge/service/ (1 files omitted)
    Dockerfile [omitted]
    pom.xml [omitted]
  frontend/
    src/
      app/
        dashboard/ (1 files omitted)
        parametres/ (1 files omitted)
        personnel/ (1 files omitted)
        layout.tsx [sig]
        page.tsx
        globals.css [omitted]
      components/
        store.tsx [sig]
        ui.tsx [sig]
        … +7 files omitted
      lib/
        api.ts [sig]
        calc.ts [sig]
        types.ts
        utils.ts [sig]
    next.config.ts [sig]
    postcss.config.mjs
    Dockerfile [omitted]
    package.json [omitted]
    tsconfig.json [omitted]
  README.md
  AGENTS.md [omitted]
  docker-compose.yaml [omitted]
```

## Files

### README.md
````md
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
````

### .github/workflows/ai-context-map.yml
```yaml
name: Update AI Context Map

on:
  push:
    paths-ignore:
      - '.context/PROJECT_MAP.md'

permissions:
  contents: write

jobs:
  update-map:
    runs-on: ubuntu-latest
    if: "!contains(github.event.head_commit.message, '[skip ci]')"
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with:
          python-version: '3.12'
      - name: Regenerate .context/PROJECT_MAP.md
        run: |
          if [ ! -f "scripts/llm_extractor.py" ]; then exit 0; fi
          mkdir -p .context
          python - "skeleton" "15000" "scripts/llm_extractor.py" << 'PYEOF'
          import re, subprocess, sys
          from pathlib import Path

          mode, max_tokens, excl = sys.argv[1], sys.argv[2], sys.argv[3]
          out = Path(".context/PROJECT_MAP.md")
          tmp = Path(".context/PROJECT_MAP.tmp.md")
          cmd = [sys.executable, "scripts/llm_extractor.py", ".", "-m", mode, "-t", max_tokens, "-o", str(tmp)]
          if excl:
              cmd += ["--exclude", excl]
          try:
              res = subprocess.run(cmd)
              if res.returncode == 0 and tmp.is_file():
                  strip_ts = lambda s: re.sub(r"^_llm_extractor .*_$", "", s, count=1, flags=re.M)
                  new_txt = tmp.read_text(encoding="utf-8", errors="ignore")
                  old_txt = out.read_text(encoding="utf-8", errors="ignore") if out.is_file() else ""
                  if strip_ts(new_txt) != strip_ts(old_txt):
                      out.write_text(new_txt, encoding="utf-8", newline="\n")
          finally:
              tmp.unlink(missing_ok=True)
          PYEOF
      - name: Commit updated map
        run: |
          if [ -n "$(git status --porcelain .context/PROJECT_MAP.md)" ]; then
            git config user.name "github-actions[bot]"
            git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
            git add .context/PROJECT_MAP.md
            git commit -m "chore(ai): update PROJECT_MAP.md [skip ci]"
            git push
          fi
```

### backend/src/main/java/ma/kyntus/conge/CongeApplication.java
```java
@SpringBootApplication
public class CongeApplication {
    public static void main(String[] args) {
        SpringApplication.run(CongeApplication.class, args);
    }
}
```

### backend/src/main/java/ma/kyntus/conge/config/DataSeeder.java · signatures only
```java
@Component
public class DataSeeder implements CommandLineRunner {

    private final ExerciceRepository exercices;
    private final EmployeeRepository employees;
    private final CongeRecordRepository records;
    private final ReferenceService refs;

    @Value("${app.seed-demo:true}")
    private boolean seedDemo;

    public DataSeeder(ExerciceRepository exercices, EmployeeRepository employees, CongeRecordRepository records, ReferenceService refs) { … }

    @Override
    @Transactional
    public void run(String... args) { … }

    private Employee emp(String mat, String nom, String service, String fonction, LocalDate anc, LocalDate emb) { … }

    private void rec(Employee e, Exercice x, double[] mois) { … }
}
```

### backend/src/main/java/ma/kyntus/conge/config/WebConfig.java · signatures only
```java
@Configuration
public class WebConfig implements WebMvcConfigurer {

    @Value("${app.cors-origins}")
    private String[] origins;

    @Override
    public void addCorsMappings(CorsRegistry registry) { … }
}
```

### backend/src/main/java/ma/kyntus/conge/domain/CongeRecord.java · signatures only
```java
@Entity
@Table(name = "conge_records",
        uniqueConstraints = @UniqueConstraint(columnNames = {"employee_id", "exercice_id"}))
public class CongeRecord {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "employee_id")
    private Employee employee;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "exercice_id")
    private Exercice exercice;

    private double jan, fev, mar, avr, mai, jui, juil, aou, sep, oct, nov, dec;

    @Column(length = 500)
    private String note;

    public double[] getMois() { … }

    public void setMois(double[] m) { … }

    public void setMoisAt(int index, double value) { … }

    public Long getId() { … }
    public void setId(Long id) { … }
    public Employee getEmployee() { … }
    public void setEmployee(Employee employee) { … }
    public Exercice getExercice() { … }
    public void setExercice(Exercice exercice) { … }
    public String getNote() { … }
    public void setNote(String note) { … }
}
```

### backend/src/main/java/ma/kyntus/conge/domain/Departement.java
```java
@Entity
@Table(name = "departements")
public class Departement {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 200)
    private String nom;

    @Column(length = 20)
    private String couleur;

    public Departement() {}

    public Departement(String nom, String couleur) {
        this.nom = nom;
        this.couleur = couleur;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getNom() { return nom; }
    public void setNom(String nom) { this.nom = nom; }
    public String getCouleur() { return couleur; }
    public void setCouleur(String couleur) { this.couleur = couleur; }
}
```

### backend/src/main/java/ma/kyntus/conge/domain/Employee.java · signatures only
```java
@Entity
@Table(name = "employees")
public class Employee {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 30)
    private String matricule;

    @Column(nullable = false, length = 200)
    private String nomPrenom;

    @ManyToOne(fetch = FetchType.EAGER)
    private Departement departement;

    @ManyToOne(fetch = FetchType.EAGER)
    private Fonction fonction;

    private LocalDate dateAnciennete;

    private LocalDate dateEmbauche;

    private String email;
    private String telephone;

    @Column(nullable = false)
    private boolean actif = true;

    public Long getId() { … }
    public void setId(Long id) { … }
    public String getMatricule() { … }
    public void setMatricule(String matricule) { … }
    public String getNomPrenom() { … }
    public void setNomPrenom(String nomPrenom) { … }
    public Departement getDepartement() { … }
    public void setDepartement(Departement departement) { … }
    public Fonction getFonction() { … }
    public void setFonction(Fonction fonction) { … }
    public LocalDate getDateAnciennete() { … }
    public void setDateAnciennete(LocalDate dateAnciennete) { … }
    public LocalDate getDateEmbauche() { … }
    public void setDateEmbauche(LocalDate dateEmbauche) { … }
    public String getEmail() { … }
    public void setEmail(String email) { … }
    public String getTelephone() { … }
    public void setTelephone(String telephone) { … }
    public boolean isActif() { … }
    public void setActif(boolean actif) { … }
}
```

### backend/src/main/java/ma/kyntus/conge/domain/Exercice.java · signatures only
```java
@Entity
@Table(name = "exercices")
public class Exercice {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private Integer annee;

    private LocalDate dateCloture;
    private LocalDate dateReference;
    private LocalDate dateExercice;

    @Column(nullable = false)
    private boolean actif;

    public Exercice() { … }

    public Exercice(Integer annee, LocalDate dateCloture, LocalDate dateReference, LocalDate dateExercice, boolean actif) { … }

    public Long getId() { … }
    public void setId(Long id) { … }
    public Integer getAnnee() { … }
    public void setAnnee(Integer annee) { … }
    public LocalDate getDateCloture() { … }
    public void setDateCloture(LocalDate dateCloture) { … }
    public LocalDate getDateReference() { … }
    public void setDateReference(LocalDate dateReference) { … }
    public LocalDate getDateExercice() { … }
    public void setDateExercice(LocalDate dateExercice) { … }
    public boolean isActif() { … }
    public void setActif(boolean actif) { … }
}
```

### backend/src/main/java/ma/kyntus/conge/domain/Fonction.java
```java
@Entity
@Table(name = "fonctions")
public class Fonction {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 150)
    private String nom;

    public Fonction() {}

    public Fonction(String nom) {
        this.nom = nom;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getNom() { return nom; }
    public void setNom(String nom) { this.nom = nom; }
}
```

### backend/src/main/java/ma/kyntus/conge/repository/CongeRecordRepository.java
```java
public interface CongeRecordRepository extends JpaRepository<CongeRecord, Long> {
    List<CongeRecord> findByExerciceIdOrderByEmployeeMatriculeAsc(Long exerciceId);
    Optional<CongeRecord> findByEmployeeIdAndExerciceId(Long employeeId, Long exerciceId);
    boolean existsByEmployeeIdAndExerciceId(Long employeeId, Long exerciceId);

    @Transactional
    void deleteByEmployeeId(Long employeeId);

    @Transactional
    void deleteByExerciceId(Long exerciceId);
}
```

### backend/src/main/java/ma/kyntus/conge/repository/DepartementRepository.java
```java
public interface DepartementRepository extends JpaRepository<Departement, Long> {
    Optional<Departement> findByNomIgnoreCase(String nom);
}
```

### backend/src/main/java/ma/kyntus/conge/repository/EmployeeRepository.java
```java
public interface EmployeeRepository extends JpaRepository<Employee, Long> {
    Optional<Employee> findByMatricule(String matricule);
    boolean existsByMatricule(String matricule);
    Optional<Employee> findFirstByNomPrenomIgnoreCase(String nomPrenom);
    long countByDepartement(Departement d);
    long countByFonction(Fonction f);
}
```

### backend/src/main/java/ma/kyntus/conge/repository/ExerciceRepository.java
```java
public interface ExerciceRepository extends JpaRepository<Exercice, Long> {
    Optional<Exercice> findFirstByActifTrue();
    Optional<Exercice> findByAnnee(Integer annee);
    List<Exercice> findAllByOrderByAnneeDesc();
}
```

### backend/src/main/java/ma/kyntus/conge/repository/FonctionRepository.java
```java
public interface FonctionRepository extends JpaRepository<Fonction, Long> {
    Optional<Fonction> findByNomIgnoreCase(String nom);
}
```

### backend/src/main/java/ma/kyntus/conge/service/CongeCalculator.java · signatures only
```java
public final class CongeCalculator {

    private CongeCalculator() { … }

    public record Input(LocalDate dateAnciennete, LocalDate dateEmbauche,
                        LocalDate dateReference, LocalDate dateExercice,
                        LocalDate today, double[] mois) {}

    public record Result(Integer nbMois2025, Integer nbMois, Double ancienDec, Double nrAnnReel,
                         String nrMoisLabel, Integer nrMois, Double droit, Double ancien,
                         Double reliquat, double totalPris, Double banque) {}

    public static Result compute(Input in) { … }

    public static double ancienBonus(double l) { … }

    static long days(LocalDate from, LocalDate to) { … }

    static Integer datedifM(LocalDate start, LocalDate end) { … }

    static Integer datedifY(LocalDate start, LocalDate end) { … }

    static Integer datedifYM(LocalDate start, LocalDate end) { … }
}
```

### backend/src/main/java/ma/kyntus/conge/service/CongeService.java · signatures only
```java
@Service
public class CongeService {

    public static final String[] MOIS = {"JAN", "FÉV", "MAR", "AVR", "MAI", "JUI", "JUIL", "AOÛ", "SEP", "OCT", "NOV", "DÉC"};

    private final CongeRecordRepository records;
    private final EmployeeRepository employees;
    private final ExerciceRepository exercices;

    public CongeService(CongeRecordRepository records, EmployeeRepository employees, ExerciceRepository exercices) { … }

    public Exercice exercice(Long id) { … }

    public CongeCalculator.Result calc(CongeRecord r) { … }

    public CongeRowDto toDto(CongeRecord r) { … }

    public List<CongeRowDto> rows(Long exerciceId) { … }

    @Transactional
    public CongeRowDto create(CongeCreate in) { … }

    @Transactional
    public CongeRowDto update(Long id, CongeUpdate in) { … }

    @Transactional
    public CongeRowDto patchMois(Long id, int index, double value) { … }

    @Transactional
    public void delete(Long id) { … }

    @Transactional
    public int addAllEmployees(Long exerciceId) { … }

    private void validate(double[] m) { … }

    public Map<String, Object> dashboard(Long exerciceId) { … }

    private Map<String, Object> mini(CongeRowDto r) { … }
}
```

### backend/src/main/java/ma/kyntus/conge/service/EmployeeService.java · signatures only
```java
@Service
public class EmployeeService {

    private final EmployeeRepository employees;
    private final CongeRecordRepository records;
    private final ReferenceService refs;

    public EmployeeService(EmployeeRepository employees, CongeRecordRepository records, ReferenceService refs) { … }

    public List<Employee> all() { … }

    public Employee get(Long id) { … }

    @Transactional
    public Employee create(EmployeeInput in) { … }

    @Transactional
    public Employee update(Long id, EmployeeInput in) { … }

    @Transactional
    public void delete(Long id) { … }

    public String nextMatricule() { … }

    private void apply(Employee e, EmployeeInput in) { … }
}
```

### backend/src/main/java/ma/kyntus/conge/service/ExcelService.java · signatures only
```java
@Service
public class ExcelService {

    public static final String TITLE = "ETAT DE CONGE -KYNTUS NETWORK MOROCCO BRANCH";
    static final String[] HEADERS = {
            "MAT", "NOM -PRENOM", "Service", "FONCTION", "DATE ANCIEN", "DATE EMB", "", "AUJOURDHUI", "DATE D EXERC",
            "NB MOIS 2025", "NB MOIS ", "ANCIEN DEC", "NR ANN REEL", "NR MOIS", "NR MOIS", "DROIT 2026", "ANCIEN",
            "RELIQUAT 2025", "JAN", "FÉV", "MAR", "AVR", "MAI", "JUI", "JUIL", "AOÛ", "SEP", "OCT", "NOV", "DÉC",
            "BANQUE DE CONGE"
    };

    private final CongeService conges;
    private final CongeRecordRepository records;
    private final EmployeeRepository employees;
    private final ExerciceRepository exercices;
    private final ReferenceService refs;

    public ExcelService(CongeService conges, CongeRecordRepository records, EmployeeRepository employees,
                        ExerciceRepository exercices, ReferenceService refs) { … }

    public byte[] export(Long exerciceId) throws IOException { … }

    private static void border(CellStyle s) { … }

    private static void text(Row r, int c, String v, CellStyle s) { … }

    private static void date(Row r, int c, LocalDate d, CellStyle s) { … }

    private static void formula(Row r, int c, String f, CellStyle s) { … }

    @Transactional
    public Map<String, Object> importFile(InputStream in, Long exerciceId, boolean replace) throws IOException { … }

    private static String matricule(Cell c, DataFormatter fmt) { … }

    private static LocalDate dateOf(Cell c) { … }

    private static double numberOf(Cell c) { … }
}
```

### backend/src/main/java/ma/kyntus/conge/service/PersonnelImportService.java · signatures only
```java
@Service
public class PersonnelImportService {

    enum Col { MAT, NOM_PRENOM, NOM, PRENOM, SERVICE, FONCTION, DATE_ANC, DATE_EMB, EMAIL, TEL, ACTIF, DATE_REF, DATE_EXERC }

    private static final Map<String, Col> SYN = new HashMap<>();
    private static final Map<String, Integer> MONTHS = new HashMap<>();

    static {
        for (String s : List.of("mat", "matricule", "matr", "code", "codeemploye", "id", "idemploye", "empid", "numero", "num", "n"))
            SYN.put(s, Col.MAT);
        for (String s : List.of("nomprenom", "nometprenom", "nomcomplet", "collaborateur", "pilote", "employe", "salarie",
                "agent", "fullname", "name", "nomprenoms", "prenomnom"))
            SYN.put(s, Col.NOM_PRENOM);
        SYN.put("nom", Col.NOM);
        SYN.put("lastname", Col.NOM);
        SYN.put("prenom", Col.PRENOM);
        SYN.put("firstname", Col.PRENOM);
        for (String s : List.of("service", "services", "departement", "dept", "pole", "equipe", "direction", "division", "team", "site"))
            SYN.put(s, Col.SERVICE);
        for (String s : List.of("fonction", "poste", "role", "metier", "job", "titre", "fonctionpilote", "typepilote", "profil"))
            SYN.put(s, Col.FONCTION);
        for (String s : List.of("dateancien", "dateanciennete", "anciennete", "datedanciennete", "dateanc"))
            SYN.put(s, Col.DATE_ANC);
        for (String s : List.of("dateemb", "dateembauche", "datedembauche", "embauche", "dateentree", "datedentree", "entree", "hiredate", "dateemboche"))
            SYN.put(s, Col.DATE_EMB);
        for (String s : List.of("email", "mail", "courriel", "adressemail", "adresseemail", "emailpro"))
            SYN.put(s, Col.EMAIL);
        for (String s : List.of("telephone", "tel", "phone", "gsm", "mobile", "portable", "numtel", "numerotelephone"))
            SYN.put(s, Col.TEL);
        for (String s : List.of("actif", "statut", "status", "etat"))
            SYN.put(s, Col.ACTIF);
        SYN.put("aujourdhui", Col.DATE_REF);
        SYN.put("datedexerc", Col.DATE_EXERC);
        SYN.put("dateexercice", Col.DATE_EXERC);

        String[][] m = {
                {"jan", "janv", "janvier", "january"}, {"fev", "fevr", "fevrier", "feb", "february"},
                {"mar", "mars", "march"}, {"avr", "avril", "apr", "april"}, {"mai", "may"},
                {"jui", "juin", "jun", "june"}, {"juil", "juillet", "jul", "july"}, {"aou", "aout", "aug", "august"},
                {"sep", "sept", "septembre", "september"}, {"oct", "octobre", "october"},
                {"nov", "novembre", "november"}, {"dec", "decembre", "december"}};
        for (int i = 0; i < 12; i++) for (String s : m[i]) MONTHS.put(s, i);
    }

    private final EmployeeRepository employees;
    private final EmployeeService employeeService;
    private final CongeRecordRepository records;
    private final CongeService conges;
    private final ReferenceService refs;

    public PersonnelImportService(EmployeeRepository employees, EmployeeService employeeService, CongeRecordRepository records,
                                  CongeService conges, ReferenceService refs) { … }

    record Parsed(int ligne, String matricule, String nomPrenom, String service, String fonction,
                  LocalDate dateAnc, LocalDate dateEmb, String email, String tel, Boolean actif, double[] mois) {}

    @Transactional
    public Map<String, Object> importFile(String filename, byte[] bytes, boolean dryRun, boolean addToExercice, Long exerciceId) throws IOException { … }

    public byte[] template() throws IOException { … }

    private static List<List<Object>> read(String filename, byte[] bytes) throws IOException { … }

    private static Object value(Cell c, FormulaEvaluator ev, DataFormatter fmt) { … }

    private static List<List<Object>> readCsv(byte[] bytes) { … }

    private static int count(String s, char c) { … }

    static String key(Object o) { … }

    private static Object cell(List<Object> r, Integer idx) { … }

    private static String text(List<Object> r, Integer idx) { … }

    private static String blankToNull(String s) { … }

    private static String matricule(Object o) { … }

    static LocalDate date(Object o) { … }

    private static double number(Object o) { … }
}
```

### backend/src/main/java/ma/kyntus/conge/service/ReferenceService.java · signatures only
```java
@Service
public class ReferenceService {

    private static final String[] PALETTE = {
            "#1f55f0", "#0ea5e9", "#6366f1", "#14b8a6", "#f59e0b", "#0b1f5c", "#38bdf8", "#10b981", "#8b5cf6", "#f43f5e"
    };

    private final DepartementRepository departements;
    private final FonctionRepository fonctions;

    public ReferenceService(DepartementRepository departements, FonctionRepository fonctions) { … }

    @Transactional
    public Departement resolveDepartement(Long id, String nom) { … }

    @Transactional
    public Fonction resolveFonction(Long id, String nom) { … }

    public String nextColor() { … }
}
```

### backend/src/main/java/ma/kyntus/conge/web/CongeController.java · signatures only
```java
@RestController
@RequestMapping("/api")
public class CongeController {

    private final CongeService service;
    private final ExcelService excel;

    public CongeController(CongeService service, ExcelService excel) { … }

    @GetMapping("/conges")
    public List<CongeRowDto> rows(@RequestParam(required = false) Long exerciceId) { … }

    @PostMapping("/conges")
    @ResponseStatus(HttpStatus.CREATED)
    public CongeRowDto create(@RequestBody CongeCreate in) { … }

    @PostMapping("/conges/add-all")
    public Map<String, Integer> addAll(@RequestParam(required = false) Long exerciceId) { … }

    @PutMapping("/conges/{id}")
    public CongeRowDto update(@PathVariable Long id, @RequestBody CongeUpdate in) { … }

    @PatchMapping("/conges/{id}/mois/{index}")
    public CongeRowDto patchMois(@PathVariable Long id, @PathVariable int index, @RequestBody MoisPatch in) { … }

    @DeleteMapping("/conges/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) { … }

    @GetMapping("/dashboard")
    public Map<String, Object> dashboard(@RequestParam(required = false) Long exerciceId) { … }

    @GetMapping("/excel/export")
    public ResponseEntity<byte[]> export(@RequestParam(required = false) Long exerciceId) throws IOException { … }

    @PostMapping(value = "/excel/import", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public Map<String, Object> importFile(@RequestParam("file") MultipartFile file,
                                          @RequestParam(required = false) Long exerciceId,
                                          @RequestParam(defaultValue = "false") boolean replace) throws IOException { … }
}
```

### backend/src/main/java/ma/kyntus/conge/web/EmployeeController.java · signatures only
```java
@RestController
@RequestMapping("/api/employees")
public class EmployeeController {

    private final EmployeeService service;
    private final PersonnelImportService importer;

    public EmployeeController(EmployeeService service, PersonnelImportService importer) { … }

    @PostMapping(value = "/import", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public Map<String, Object> importFile(@RequestParam("file") MultipartFile file,
                                          @RequestParam(defaultValue = "false") boolean dryRun,
                                          @RequestParam(defaultValue = "true") boolean addToExercice,
                                          @RequestParam(required = false) Long exerciceId) throws IOException { … }

    @GetMapping("/template")
    public ResponseEntity<byte[]> template() throws IOException { … }

    @GetMapping
    public List<EmployeeDto> all() { … }

    @GetMapping("/next-matricule")
    public Map<String, String> nextMatricule() { … }

    @GetMapping("/{id}")
    public EmployeeDto get(@PathVariable Long id) { … }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public EmployeeDto create(@RequestBody EmployeeInput in) { … }

    @PutMapping("/{id}")
    public EmployeeDto update(@PathVariable Long id, @RequestBody EmployeeInput in) { … }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) { … }
}
```

### backend/src/main/java/ma/kyntus/conge/web/ReferenceController.java · signatures only
```java
@RestController
@RequestMapping("/api")
public class ReferenceController {

    private final DepartementRepository departements;
    private final FonctionRepository fonctions;
    private final EmployeeRepository employees;
    private final ExerciceRepository exercices;
    private final CongeRecordRepository records;
    private final ReferenceService refs;

    public ReferenceController(DepartementRepository departements, FonctionRepository fonctions, EmployeeRepository employees,
                               ExerciceRepository exercices, CongeRecordRepository records, ReferenceService refs) { … }

    @GetMapping("/departements")
    public List<RefDto> departements() { … }

    @PostMapping("/departements")
    @ResponseStatus(HttpStatus.CREATED)
    public RefDto createDepartement(@RequestBody RefInput in) { … }

    @PutMapping("/departements/{id}")
    public RefDto updateDepartement(@PathVariable Long id, @RequestBody RefInput in) { … }

    @DeleteMapping("/departements/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteDepartement(@PathVariable Long id) { … }

    @GetMapping("/fonctions")
    public List<RefDto> fonctions() { … }

    @PostMapping("/fonctions")
    @ResponseStatus(HttpStatus.CREATED)
    public RefDto createFonction(@RequestBody RefInput in) { … }

    @PutMapping("/fonctions/{id}")
    public RefDto updateFonction(@PathVariable Long id, @RequestBody RefInput in) { … }

    @DeleteMapping("/fonctions/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteFonction(@PathVariable Long id) { … }

    @GetMapping("/exercices")
    public List<ExerciceDto> exercices() { … }

    @PostMapping("/exercices")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public ExerciceDto createExercice(@RequestBody ExerciceInput in) { … }

    @PutMapping("/exercices/{id}")
    @Transactional
    public ExerciceDto updateExercice(@PathVariable Long id, @RequestBody ExerciceInput in) { … }

    @DeleteMapping("/exercices/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void deleteExercice(@PathVariable Long id) { … }

    private void deactivateAll() { … }
}
```

### backend/src/main/java/ma/kyntus/conge/web/dto/Dtos.java · signatures only
```java
public final class Dtos {
    private Dtos() { … }

    public record RefDto(Long id, String nom, String couleur, long usage) {
        public static RefDto of(Departement d, long usage) { … }
        public static RefDto of(Fonction f, long usage) { … }
    }

    public record RefInput(String nom, String couleur) {}

    public record EmployeeDto(Long id, String matricule, String nomPrenom,
                              Long departementId, String departement, String departementCouleur,
                              Long fonctionId, String fonction,
                              LocalDate dateAnciennete, LocalDate dateEmbauche,
                              String email, String telephone, boolean actif) {
        public static EmployeeDto of(Employee e) { … }
    }

    public record EmployeeInput(String matricule, String nomPrenom,
                                Long departementId, String departementNom,
                                Long fonctionId, String fonctionNom,
                                LocalDate dateAnciennete, LocalDate dateEmbauche,
                                String email, String telephone, Boolean actif) {}

    public record ExerciceDto(Long id, Integer annee, LocalDate dateCloture, LocalDate dateReference,
                              LocalDate dateExercice, boolean actif) {
        public static ExerciceDto of(Exercice x) { … }
    }

    public record ExerciceInput(Integer annee, LocalDate dateCloture, LocalDate dateReference,
                                LocalDate dateExercice, Boolean actif) {}

    public record CongeRowDto(Long id, Long exerciceId, EmployeeDto employee, double[] mois, String note,
                              CongeCalculator.Result calc) {}

    public record CongeCreate(Long employeeId, Long exerciceId) {}

    public record CongeUpdate(Long employeeId, double[] mois, String note) {}

    public record MoisPatch(double value) {}
}
```

### backend/src/main/resources/application.yml
```yaml
server:
  port: ${SERVER_PORT:8090}

spring:
  application:
    name: conge-backend
  datasource:
    url: jdbc:h2:file:./data/congedb;AUTO_SERVER=TRUE
    username: sa
    password:
  ***
    hibernate:
      ddl-auto: update
    open-in-view: false
    properties:
      hibernate.format_sql: false
  h2:
    console:
      enabled: true
      path: /h2-console
  servlet:
    multipart:
      max-file-size: 20MB
      max-request-size: 20MB

app:
  cors-origins: ${APP_CORS_ORIGINS:http://localhost:3000,http://10.10.10.25:2765}
  seed-demo: ${APP_SEED_DEMO:true}
```

### frontend/next.config.ts · signatures only
```ts
import type { NextConfig } from "next";

const API = process.env.API_URL ?? "http://localhost:8090";

const nextConfig: NextConfig = {
  output: "standalone",
  reactStrictMode: true,
  async rewrites() { … },
};

export default nextConfig;
```

### frontend/postcss.config.mjs
```js
const config = {
  plugins: {
    "@tailwindcss/postcss": {},
  },
};

export default config;
```

### frontend/src/app/layout.tsx · signatures only
```tsx
import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { Toaster } from "sonner";
import { Background } from "@/components/Background";
import { Shell } from "@/components/Shell";
import { StoreProvider } from "@/components/store";
import "./globals.css";

export const metadata: Metadata = {
  title: "État de Congé — Kyntus Network Morocco Branch",
  description: "Gestion intelligente des congés, calcul automatique des droits et tableau de bord analytique.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) { … }
```

### frontend/src/app/page.tsx
```tsx
import { CongeTable } from "@/components/CongeTable";

export default function HomePage() {
  return <CongeTable />;
}
```

### frontend/src/components/store.tsx · signatures only
```tsx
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
  version: number;
  bump: () => void;
};

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) { … }

export function useStore() { … }
```

### frontend/src/components/ui.tsx · signatures only
```tsx
"use client";

import { AnimatePresence, motion, useMotionValue, useSpring, useTransform, animate } from "framer-motion";
import { Loader2, X } from "lucide-react";
import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { avatarGradient, cn, initials } from "@/lib/utils";

type BtnProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "ghost" | "outline" | "danger" | "subtle";
  size?: "sm" | "md" | "icon";
  loading?: boolean;
  magnetic?: boolean;
};

export function Button({ variant = "primary", size = "md", loading, magnetic = true, className, children, onClick, ...rest }: BtnProps) { … }

export function Card({ className, children, spotlight = true, ...rest }: React.HTMLAttributes<HTMLDivElement> & { spotlight?: boolean }) { … }

export function Tilt({ children, className, max = 6 }: { children: React.ReactNode; className?: string; max?: number }) { … }

export function AnimatedNumber({ value, decimals = 0, suffix = "", className }: { value: number; decimals?: number; suffix?: string; className?: string }) { … }

export function Avatar({ name, size = 32, className }: { name: string; size?: number; className?: string }) { … }

export function Badge({ color, children, className }: { color?: string | null; children: React.ReactNode; className?: string }) { … }

export function Modal({ open, onClose, title, subtitle, children, width = 560, icon }: {
  open: boolean; onClose: () => void; title: string; subtitle?: string; children: React.ReactNode; width?: number; icon?: React.ReactNode;
}) { … }

export function Tip({ content, children, side = "top" }: { content: React.ReactNode; children: React.ReactNode; side?: "top" | "bottom" }) { … }

export function Skeleton({ className }: { className?: string }) { … }

export function PageHeader({ title, subtitle, icon, actions }: { title: string; subtitle?: string; icon?: React.ReactNode; actions?: React.ReactNode }) { … }

export function Field({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) { … }
```

### frontend/src/lib/api.ts · signatures only
```ts
import type { CongeRow, Dashboard, Employee, EmployeeInput, Exercice, PersonnelImportResult, Ref } from "./types";

export class ApiError extends Error {
  constructor(public status: number, message: string) { … }
}

async function req<T>(path: string, init?: RequestInit): Promise<T> { … }

const json = (body: unknown) => JSON.stringify(body);

export const api = {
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

  employees: () => req<Employee[]>("/employees"),
  nextMatricule: () => req<{ matricule: string }>("/employees/next-matricule"),
  createEmployee: (e: EmployeeInput) => req<Employee>("/employees", { method: "POST", body: json(e) }),
  updateEmployee: (id: number, e: EmployeeInput) => req<Employee>(`/employees/${id}`, { method: "PUT", body: json(e) }),
  deleteEmployee: (id: number) => req<void>(`/employees/${id}`, { method: "DELETE" }),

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

  importExcel: (file: File, exerciceId?: number, replace = false) => { … },
  importPersonnel: (file: File, opts: { dryRun: boolean; addToExercice: boolean; exerciceId?: number }) => { … },
  personnelTemplateUrl: () => "/api/employees/template",
  exportUrl: (exerciceId?: number) => `/api/excel/export${exerciceId ? `?exerciceId=${exerciceId}` : ""}`,
};

export function toInput(e: Employee, patch: Partial<EmployeeInput> = {}): EmployeeInput { … }
```

### frontend/src/lib/calc.ts · signatures only
```ts
import type { Calc } from "./types";

type D = { y: number; m: number; d: number };

function parse(s: string | null | undefined): D | null { … }
const utc = (x: D) => Date.UTC(x.y, x.m - 1, x.d);
const days = (a: D, b: D) => Math.round((utc(b) - utc(a)) / 86400000);
const plusDays = (x: D, n: number): D => { … };

export function todayISO(): string { … }

export function datedifM(a: D | null, b: D | null): number | null { … }

export function ancienBonus(l: number): number { … }

export function compute(input: {
  dateAnciennete: string | null;
  dateEmbauche: string | null;
  dateReference: string | null;
  dateExercice: string | null;
  mois: number[];
  today?: string;
}): Calc { … }

export const FORMULAS: Record<string, string> = {
  nbMois2025: '=DATEDIF(F, TODAY(), "m")',
  nbMois: "=ROUNDDOWN((H-F)/30, 0)",
  ancienDec: "=(H-E)/360",
  nrAnnReel: "=(H-F)/365",
  nrMoisLabel: '=DATEDIF(H, I+1, "y") & "ans" & DATEDIF(H, I+1, "ym") & "mois"',
  nrMois: '=DATEDIF(H, TODAY(), "m")',
  droit: "=O * 1.5",
  ancien: "=IF(L<5,0,IF(L<11,1.5,IF(L<16,3,IF(L<21,4.5,IF(L<26,6)))))",
  reliquat: "=1.5*J - 3.5",
  banque: "=(R+Q) - SOMME(JAN:DÉC)",
};
```

### frontend/src/lib/types.ts
```ts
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
```

### frontend/src/lib/utils.ts · signatures only
```ts
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) { … }

export const MOIS = ["JAN", "FÉV", "MAR", "AVR", "MAI", "JUI", "JUIL", "AOÛ", "SEP", "OCT", "NOV", "DÉC"];

export function fmtDate(s: string | null | undefined): string { … }

export function fmtNum(n: number | null | undefined, digits = 2): string { … }

export function initials(name: string): string { … }

const AVATAR_GRADIENTS = [
  "from-blue-500 to-blue-700",
  "from-sky-400 to-blue-600",
  "from-indigo-400 to-blue-600",
  "from-cyan-400 to-sky-600",
  "from-blue-400 to-indigo-600",
  "from-sky-500 to-indigo-500",
  "from-slate-500 to-blue-700",
  "from-teal-400 to-sky-600",
];

export function avatarGradient(seed: string): string { … }

export function normalize(s: string): string { … }

export function yearsSince(iso: string | null): number | null { … }
```
## Not included
- omitted (budget): 21 files — see `[omitted]` in Structure
