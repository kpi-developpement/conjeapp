package ma.kyntus.conge.service;

import ma.kyntus.conge.domain.CongeRecord;
import ma.kyntus.conge.domain.Employee;
import ma.kyntus.conge.domain.Exercice;
import ma.kyntus.conge.repository.CongeRecordRepository;
import ma.kyntus.conge.repository.EmployeeRepository;
import ma.kyntus.conge.web.ApiErrors;
import org.apache.poi.ss.usermodel.*;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.ByteBuffer;
import java.nio.charset.CharacterCodingException;
import java.nio.charset.CodingErrorAction;
import java.nio.charset.StandardCharsets;
import java.text.Normalizer;
import java.time.LocalDate;
import java.util.*;

/**
 * Import « intelligent » d'un fichier de pilotes / collaborateurs (.xlsx, .xls ou .csv).
 * Les colonnes sont reconnues par leur nom (dans n'importe quel ordre), avec de nombreux synonymes :
 * MAT, NOM -PRENOM (ou NOM + PRENOM), Service, FONCTION, DATE ANCIEN, DATE EMB, Email, Téléphone, JAN..DÉC.
 * Un mode aperçu (dryRun) permet de vérifier le résultat avant d'écrire en base.
 */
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
                                  CongeService conges, ReferenceService refs) {
        this.employees = employees;
        this.employeeService = employeeService;
        this.records = records;
        this.conges = conges;
        this.refs = refs;
    }

    /** Une ligne lue du fichier, sous forme texte/dates déjà normalisées. */
    record Parsed(int ligne, String matricule, String nomPrenom, String service, String fonction,
                  LocalDate dateAnc, LocalDate dateEmb, String email, String tel, Boolean actif, double[] mois) {}

    // ------------------------------------------------------------------ API

    @Transactional
    public Map<String, Object> importFile(String filename, byte[] bytes, boolean dryRun, boolean addToExercice, Long exerciceId) throws IOException {
        List<List<Object>> table = read(filename, bytes);
        if (table.isEmpty()) throw ApiErrors.bad("Le fichier est vide");

        // 1. Trouver la ligne d'en-têtes (celle qui reconnaît le plus de colonnes)
        int headerRow = -1, bestScore = 0;
        for (int i = 0; i < Math.min(table.size(), 30); i++) {
            int score = 0;
            boolean hasName = false;
            for (Object o : table.get(i)) {
                String k = key(o);
                Col c = SYN.get(k);
                if (c != null) { score++; if (c == Col.NOM_PRENOM || c == Col.NOM) hasName = true; }
                else if (MONTHS.containsKey(k)) score++;
            }
            if (hasName && score > bestScore) { bestScore = score; headerRow = i; }
        }
        if (headerRow < 0)
            throw ApiErrors.bad("Impossible de trouver la colonne du nom. Ajoutez un en-tête « NOM -PRENOM » (ou « Nom » + « Prénom »).");

        Map<Col, Integer> cols = new EnumMap<>(Col.class);
        Map<Col, String> colNames = new EnumMap<>(Col.class);
        int[] monthCols = new int[12];
        Arrays.fill(monthCols, -1);
        List<Object> header = table.get(headerRow);
        for (int c = 0; c < header.size(); c++) {
            String raw = Objects.toString(header.get(c), "").trim();
            String k = key(raw);
            Col col = SYN.get(k);
            if (col != null && !cols.containsKey(col)) { cols.put(col, c); colNames.put(col, raw); }
            else if (MONTHS.containsKey(k) && monthCols[MONTHS.get(k)] < 0) monthCols[MONTHS.get(k)] = c;
        }
        boolean hasMonths = Arrays.stream(monthCols).anyMatch(i -> i >= 0);

        // 2. Lire les lignes
        List<Parsed> parsed = new ArrayList<>();
        List<Map<String, Object>> erreurs = new ArrayList<>();
        LocalDate dateRef = null, dateExerc = null;
        for (int i = headerRow + 1; i < table.size(); i++) {
            List<Object> r = table.get(i);
            String nom = text(r, cols.get(Col.NOM_PRENOM));
            if (nom.isEmpty()) {
                String n = text(r, cols.get(Col.NOM)), p = text(r, cols.get(Col.PRENOM));
                nom = (n + " " + p).trim();
            }
            String mat = matricule(cell(r, cols.get(Col.MAT)));
            if (nom.isEmpty() && mat.isEmpty()) continue;
            if (nom.isEmpty()) {
                erreurs.add(Map.of("ligne", i + 1, "message", "Nom manquant (matricule " + mat + ")"));
                continue;
            }
            if (dateRef == null) dateRef = date(cell(r, cols.get(Col.DATE_REF)));
            if (dateExerc == null) dateExerc = date(cell(r, cols.get(Col.DATE_EXERC)));

            double[] mois = null;
            if (hasMonths) {
                mois = new double[12];
                for (int k = 0; k < 12; k++) {
                    double v = number(cell(r, monthCols[k]));
                    if (v < 0 || v > 31) {
                        erreurs.add(Map.of("ligne", i + 1, "message", nom + " : valeur " + v + " invalide pour le mois " + CongeService.MOIS[k] + " (ignorée)"));
                        v = 0;
                    }
                    mois[k] = v;
                }
            }
            String actifTxt = key(cell(r, cols.get(Col.ACTIF)));
            Boolean actif = actifTxt.isEmpty() ? null
                    : !(actifTxt.startsWith("non") || actifTxt.startsWith("inactif") || actifTxt.equals("0") || actifTxt.equals("false") || actifTxt.startsWith("sorti"));
            parsed.add(new Parsed(i + 1, mat, nom.replaceAll("\\s+", " ").toUpperCase(),
                    text(r, cols.get(Col.SERVICE)), text(r, cols.get(Col.FONCTION)),
                    Optional.ofNullable(date(cell(r, cols.get(Col.DATE_ANC)))).orElse(date(cell(r, cols.get(Col.DATE_EMB)))),
                    date(cell(r, cols.get(Col.DATE_EMB))),
                    blankToNull(text(r, cols.get(Col.EMAIL))), blankToNull(text(r, cols.get(Col.TEL))), actif, mois));
        }
        if (parsed.isEmpty()) throw ApiErrors.bad("Aucune ligne exploitable trouvée sous les en-têtes");

        // 3. Appliquer (ou simuler)
        Exercice x = null;
        if (addToExercice) {
            try { x = conges.exercice(exerciceId); } catch (Exception ignored) { }
        }
        int crees = 0, maj = 0;
        int nextMat = Integer.parseInt(employeeService.nextMatricule());
        Set<String> seen = new HashSet<>();
        List<Map<String, Object>> apercu = new ArrayList<>();

        for (Parsed p : parsed) {
            String dedupKey = !p.matricule().isEmpty() ? "m:" + p.matricule() : "n:" + p.nomPrenom();
            if (!seen.add(dedupKey)) {
                erreurs.add(Map.of("ligne", p.ligne(), "message", p.nomPrenom() + " apparaît plusieurs fois (doublon ignoré)"));
                continue;
            }
            Employee e = !p.matricule().isEmpty()
                    ? employees.findByMatricule(p.matricule()).orElse(null)
                    : employees.findFirstByNomPrenomIgnoreCase(p.nomPrenom()).orElse(null);
            boolean isNew = e == null;
            String mat = isNew ? (p.matricule().isEmpty() ? String.format("%06d", nextMat++) : p.matricule()) : e.getMatricule();
            if (isNew) crees++; else maj++;

            if (!dryRun) {
                if (isNew) { e = new Employee(); e.setMatricule(mat); }
                e.setNomPrenom(p.nomPrenom());
                if (!p.service().isEmpty()) e.setDepartement(refs.resolveDepartement(null, p.service()));
                if (!p.fonction().isEmpty()) e.setFonction(refs.resolveFonction(null, p.fonction()));
                if (p.dateAnc() != null) e.setDateAnciennete(p.dateAnc());
                if (p.dateEmb() != null) e.setDateEmbauche(p.dateEmb());
                if (e.getDateAnciennete() == null && p.dateEmb() != null) e.setDateAnciennete(p.dateEmb());
                if (p.email() != null) e.setEmail(p.email());
                if (p.tel() != null) e.setTelephone(p.tel());
                if (p.actif() != null) e.setActif(p.actif());
                e = employees.save(e);

                if (x != null && e.isActif()) {
                    final Employee emp = e;
                    final Exercice ex = x;
                    CongeRecord rec = records.findByEmployeeIdAndExerciceId(e.getId(), x.getId()).orElseGet(() -> {
                        CongeRecord nr = new CongeRecord();
                        nr.setEmployee(emp);
                        nr.setExercice(ex);
                        return nr;
                    });
                    if (p.mois() != null) rec.setMois(p.mois());
                    records.save(rec);
                }
            }

            if (apercu.size() < 200) {
                Map<String, Object> row = new LinkedHashMap<>();
                row.put("ligne", p.ligne());
                row.put("statut", isNew ? "nouveau" : "maj");
                row.put("matricule", mat);
                row.put("nomPrenom", p.nomPrenom());
                row.put("service", p.service().isEmpty() ? null : p.service());
                row.put("fonction", p.fonction().isEmpty() ? null : p.fonction());
                row.put("dateAnciennete", p.dateAnc());
                row.put("dateEmbauche", p.dateEmb());
                row.put("totalPris", p.mois() == null ? null : Arrays.stream(p.mois()).sum());
                apercu.add(row);
            }
        }

        if (!dryRun && x != null && (dateRef != null || dateExerc != null)) {
            if (dateRef != null) x.setDateReference(dateRef);
            if (dateExerc != null) x.setDateExercice(dateExerc);
        }

        Map<String, String> colonnes = new LinkedHashMap<>();
        colNames.forEach((k, v) -> colonnes.put(k.name(), v));
        int nbMois = (int) Arrays.stream(monthCols).filter(i -> i >= 0).count();
        if (nbMois > 0) colonnes.put("MOIS", nbMois + " mois (JAN..DÉC)");

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("dryRun", dryRun);
        out.put("lignes", crees + maj);
        out.put("crees", crees);
        out.put("misAJour", maj);
        out.put("colonnes", colonnes);
        out.put("erreurs", erreurs);
        out.put("apercu", apercu);
        out.put("exerciceAnnee", x == null ? null : x.getAnnee());
        return out;
    }

    /** Modèle Excel vierge à remplir. */
    public byte[] template() throws IOException {
        try (Workbook wb = new XSSFWorkbook(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Sheet sh = wb.createSheet("Pilotes");
            String[] h = {"MAT", "NOM -PRENOM", "Service", "FONCTION", "DATE ANCIEN", "DATE EMB", "EMAIL", "TELEPHONE",
                    "JAN", "FÉV", "MAR", "AVR", "MAI", "JUI", "JUIL", "AOÛ", "SEP", "OCT", "NOV", "DÉC"};
            CellStyle head = wb.createCellStyle();
            Font f = wb.createFont();
            f.setBold(true);
            f.setColor(IndexedColors.WHITE.getIndex());
            head.setFont(f);
            head.setFillForegroundColor(IndexedColors.ROYAL_BLUE.getIndex());
            head.setFillPattern(FillPatternType.SOLID_FOREGROUND);
            CellStyle date = wb.createCellStyle();
            date.setDataFormat(wb.getCreationHelper().createDataFormat().getFormat("dd/mm/yyyy"));
            Row r = sh.createRow(0);
            for (int i = 0; i < h.length; i++) {
                Cell c = r.createCell(i);
                c.setCellValue(h[i]);
                c.setCellStyle(head);
                sh.setColumnWidth(i, (i < 2 ? 24 : i < 4 ? 30 : i < 8 ? 16 : 7) * 256);
            }
            Object[][] ex = {
                    {"", "EXEMPLE PILOTE", "Pôle client / Gestion du retard/satcli", "Pilote CA", LocalDate.of(2023, 3, 1), LocalDate.of(2023, 3, 1), "exemple.pilote@kyntus.ma", "+212 6 00 00 00 00"},
            };
            for (int i = 0; i < ex.length; i++) {
                Row row = sh.createRow(i + 1);
                for (int c = 0; c < ex[i].length; c++) {
                    Cell cell = row.createCell(c);
                    if (ex[i][c] instanceof LocalDate d) { cell.setCellValue(d); cell.setCellStyle(date); }
                    else cell.setCellValue(String.valueOf(ex[i][c]));
                }
                for (int k = 0; k < 12; k++) row.createCell(8 + k).setCellValue(0);
            }
            sh.createFreezePane(2, 1);
            wb.write(out);
            return out.toByteArray();
        }
    }

    // ------------------------------------------------------------------ lecture

    private static List<List<Object>> read(String filename, byte[] bytes) throws IOException {
        String name = filename == null ? "" : filename.toLowerCase(Locale.ROOT);
        if (name.endsWith(".csv") || name.endsWith(".txt")) return readCsv(bytes);
        try (Workbook wb = WorkbookFactory.create(new java.io.ByteArrayInputStream(bytes))) {
            FormulaEvaluator ev = wb.getCreationHelper().createFormulaEvaluator();
            // Feuille avec le plus de lignes non vides
            Sheet sh = wb.getSheetAt(0);
            for (int s = 1; s < wb.getNumberOfSheets(); s++)
                if (wb.getSheetAt(s).getPhysicalNumberOfRows() > sh.getPhysicalNumberOfRows()) sh = wb.getSheetAt(s);
            List<List<Object>> out = new ArrayList<>();
            DataFormatter fmt = new DataFormatter(Locale.FRANCE);
            for (int i = 0; i <= sh.getLastRowNum(); i++) {
                Row r = sh.getRow(i);
                List<Object> row = new ArrayList<>();
                if (r != null) {
                    for (int c = 0; c < Math.max(0, r.getLastCellNum()); c++) {
                        Cell cell = r.getCell(c);
                        row.add(value(cell, ev, fmt));
                    }
                }
                out.add(row);
            }
            return out;
        } catch (org.apache.poi.UnsupportedFileFormatException | org.apache.poi.EmptyFileException e) {
            // Peut-être un CSV mal nommé
            return readCsv(bytes);
        }
    }

    private static Object value(Cell c, FormulaEvaluator ev, DataFormatter fmt) {
        if (c == null) return null;
        CellType t = c.getCellType();
        if (t == CellType.FORMULA) {
            try { t = ev.evaluateFormulaCell(c); } catch (Exception e) { t = c.getCachedFormulaResultType(); }
        }
        return switch (t) {
            case NUMERIC -> DateUtil.isCellDateFormatted(c)
                    ? DateUtil.getLocalDateTime(c.getNumericCellValue()).toLocalDate()
                    : (Object) c.getNumericCellValue();
            case BOOLEAN -> c.getBooleanCellValue();
            case STRING -> c.getStringCellValue();
            default -> fmt.formatCellValue(c);
        };
    }

    private static List<List<Object>> readCsv(byte[] bytes) {
        String s;
        try {
            s = StandardCharsets.UTF_8.newDecoder().onMalformedInput(CodingErrorAction.REPORT)
                    .decode(ByteBuffer.wrap(bytes)).toString();
        } catch (CharacterCodingException e) {
            s = new String(bytes, java.nio.charset.Charset.forName("windows-1252"));
        }
        if (s.startsWith("﻿")) s = s.substring(1);
        String first = s.lines().findFirst().orElse("");
        char sep = count(first, ';') >= count(first, ',') ? (count(first, ';') >= count(first, '\t') ? ';' : '\t')
                : (count(first, ',') >= count(first, '\t') ? ',' : '\t');
        List<List<Object>> out = new ArrayList<>();
        List<Object> row = new ArrayList<>();
        StringBuilder cur = new StringBuilder();
        boolean q = false;
        for (int i = 0; i < s.length(); i++) {
            char ch = s.charAt(i);
            if (q) {
                if (ch == '"') {
                    if (i + 1 < s.length() && s.charAt(i + 1) == '"') { cur.append('"'); i++; }
                    else q = false;
                } else cur.append(ch);
            } else if (ch == '"') q = true;
            else if (ch == sep) { row.add(cur.toString()); cur.setLength(0); }
            else if (ch == '\n' || ch == '\r') {
                if (ch == '\r' && i + 1 < s.length() && s.charAt(i + 1) == '\n') i++;
                row.add(cur.toString());
                cur.setLength(0);
                out.add(row);
                row = new ArrayList<>();
            } else cur.append(ch);
        }
        if (cur.length() > 0 || !row.isEmpty()) { row.add(cur.toString()); out.add(row); }
        return out;
    }

    private static int count(String s, char c) {
        int n = 0;
        for (char x : s.toCharArray()) if (x == c) n++;
        return n;
    }

    // ------------------------------------------------------------------ conversions

    static String key(Object o) {
        if (o == null) return "";
        String s = Normalizer.normalize(o.toString(), Normalizer.Form.NFD).replaceAll("\\p{M}", "");
        return s.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]", "");
    }

    private static Object cell(List<Object> r, Integer idx) {
        if (idx == null || idx < 0 || idx >= r.size()) return null;
        return r.get(idx);
    }

    private static String text(List<Object> r, Integer idx) {
        Object o = cell(r, idx);
        if (o == null) return "";
        if (o instanceof Double d) return d == Math.rint(d) ? String.valueOf(d.longValue()) : d.toString();
        return o.toString().trim();
    }

    private static String blankToNull(String s) { return s == null || s.isBlank() ? null : s.trim(); }

    private static String matricule(Object o) {
        if (o == null) return "";
        if (o instanceof Double d) return String.format("%06d", d.longValue());
        String s = o.toString().trim();
        return s.matches("\\d{1,5}") ? String.format("%06d", Long.parseLong(s)) : s;
    }

    static LocalDate date(Object o) {
        if (o == null) return null;
        if (o instanceof LocalDate d) return d;
        if (o instanceof Double d) {
            if (d > 20000 && d < 80000) return DateUtil.getLocalDateTime(d).toLocalDate();
            return null;
        }
        String s = o.toString().trim();
        if (s.isEmpty()) return null;
        try {
            if (s.matches("\\d{4}-\\d{1,2}-\\d{1,2}.*")) {
                String[] p = s.substring(0, Math.min(10, s.length())).split("-");
                return LocalDate.of(Integer.parseInt(p[0]), Integer.parseInt(p[1]), Integer.parseInt(p[2].replaceAll("\\D.*", "")));
            }
            String[] p = s.split("[/.\\-\\s]+");
            if (p.length >= 3) {
                int d = Integer.parseInt(p[0]), m = Integer.parseInt(p[1]), y = Integer.parseInt(p[2].replaceAll("\\D.*", ""));
                if (y < 100) y += y > 50 ? 1900 : 2000;
                return LocalDate.of(y, m, d);
            }
            if (s.matches("\\d{5}")) return DateUtil.getLocalDateTime(Double.parseDouble(s)).toLocalDate();
        } catch (Exception ignored) { }
        return null;
    }

    private static double number(Object o) {
        if (o == null) return 0;
        if (o instanceof Double d) return d;
        String s = o.toString().trim().replace(',', '.');
        if (s.isEmpty() || s.equals("-")) return 0;
        try { return Double.parseDouble(s); } catch (NumberFormatException e) { return 0; }
    }
}
