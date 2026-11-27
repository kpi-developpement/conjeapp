package ma.kyntus.conge.service;

import ma.kyntus.conge.domain.CongeRecord;
import ma.kyntus.conge.domain.Employee;
import ma.kyntus.conge.domain.Exercice;
import ma.kyntus.conge.repository.CongeRecordRepository;
import ma.kyntus.conge.repository.EmployeeRepository;
import ma.kyntus.conge.repository.ExerciceRepository;
import ma.kyntus.conge.web.ApiErrors;
import org.apache.poi.ss.usermodel.*;
import org.apache.poi.ss.util.CellRangeAddress;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** Import / export au format exact du fichier Excel d'origine (mêmes colonnes, mêmes formules). */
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
                        ExerciceRepository exercices, ReferenceService refs) {
        this.conges = conges;
        this.records = records;
        this.employees = employees;
        this.exercices = exercices;
        this.refs = refs;
    }

    // ------------------------------------------------------------------ export

    public byte[] export(Long exerciceId) throws IOException {
        Exercice x = conges.exercice(exerciceId);
        List<CongeRecord> list = records.findByExerciceIdOrderByEmployeeMatriculeAsc(x.getId());
        String droitTitle = "DROIT " + x.getAnnee();
        String reliqTitle = "RELIQUAT " + (x.getAnnee() - 1);
        String moisTitle = "NB MOIS " + (x.getAnnee() - 1);

        try (Workbook wb = new XSSFWorkbook(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Sheet sh = wb.createSheet("Feuil1");
            CreationHelper ch = wb.getCreationHelper();

            Font bold = wb.createFont();
            bold.setBold(true);
            Font white = wb.createFont();
            white.setBold(true);
            white.setColor(IndexedColors.WHITE.getIndex());

            CellStyle title = wb.createCellStyle();
            Font tf = wb.createFont();
            tf.setBold(true);
            tf.setFontHeightInPoints((short) 14);
            title.setFont(tf);

            CellStyle head = wb.createCellStyle();
            head.setFont(white);
            head.setFillForegroundColor(IndexedColors.DARK_BLUE.getIndex());
            head.setFillPattern(FillPatternType.SOLID_FOREGROUND);
            head.setAlignment(HorizontalAlignment.CENTER);
            head.setVerticalAlignment(VerticalAlignment.CENTER);
            head.setWrapText(true);
            border(head);

            CellStyle txt = wb.createCellStyle();
            border(txt);
            CellStyle date = wb.createCellStyle();
            date.setDataFormat(ch.createDataFormat().getFormat("dd/mm/yyyy"));
            border(date);
            CellStyle num = wb.createCellStyle();
            num.setDataFormat(ch.createDataFormat().getFormat("0.00"));
            border(num);
            CellStyle bank = wb.createCellStyle();
            bank.cloneStyleFrom(num);
            bank.setFont(bold);
            bank.setFillForegroundColor(IndexedColors.LIGHT_GREEN.getIndex());
            bank.setFillPattern(FillPatternType.SOLID_FOREGROUND);

            Row r1 = sh.createRow(0);
            r1.setHeightInPoints(18.75f);
            Cell t = r1.createCell(0);
            t.setCellValue(TITLE);
            t.setCellStyle(title);
            sh.addMergedRegion(new CellRangeAddress(0, 0, 0, 30));

            Row r2 = sh.createRow(1);
            r2.setHeightInPoints(40.5f);
            for (int c = 0; c < HEADERS.length; c++) {
                Cell cell = r2.createCell(c);
                String h = HEADERS[c];
                if (c == 9) h = moisTitle;
                if (c == 15) h = droitTitle;
                if (c == 17) h = reliqTitle;
                cell.setCellValue(h);
                cell.setCellStyle(head);
            }

            int rowIdx = 2;
            for (CongeRecord rec : list) {
                Employee e = rec.getEmployee();
                Row row = sh.createRow(rowIdx);
                int n = rowIdx + 1; // numéro de ligne Excel
                text(row, 0, e.getMatricule(), txt);
                text(row, 1, e.getNomPrenom(), txt);
                text(row, 2, e.getDepartement() == null ? "" : e.getDepartement().getNom(), txt);
                text(row, 3, e.getFonction() == null ? "" : e.getFonction().getNom(), txt);
                date(row, 4, e.getDateAnciennete(), date);
                date(row, 5, e.getDateEmbauche(), date);
                date(row, 6, x.getDateCloture(), date);
                date(row, 7, x.getDateReference(), date);
                date(row, 8, x.getDateExercice(), date);
                formula(row, 9, "DATEDIF(F" + n + ",TODAY(),\"m\")", num);
                formula(row, 10, "ROUNDDOWN((H" + n + "-F" + n + ")/30,0)", num);
                formula(row, 11, "+(H" + n + "-E" + n + ")/360", num);
                formula(row, 12, "(H" + n + "-F" + n + ")/365", num);
                formula(row, 13, "DATEDIF(H" + n + ",I" + n + "+1,\"y\")&\"ans\"&DATEDIF(H" + n + ",I" + n + "+1,\"ym\")&\"mois\"", txt);
                formula(row, 14, "DATEDIF(H" + n + ",TODAY(),\"m\")", num);
                formula(row, 15, "+O" + n + "*1.5", num);
                formula(row, 16, "+IF(L" + n + "<5,0,IF(L" + n + "<11,1.5,IF(L" + n + "<16,3,IF(L" + n + "<21,4.5,IF(L" + n + "<26,6)))))", num);
                formula(row, 17, "1.5*J" + n + "-3.5", num);
                double[] m = rec.getMois();
                for (int i = 0; i < 12; i++) {
                    Cell c = row.createCell(18 + i);
                    c.setCellValue(m[i]);
                    c.setCellStyle(num);
                }
                formula(row, 30, "+(R" + n + "+Q" + n + ")-(S" + n + "+T" + n + "+U" + n + "+V" + n + "+W" + n + "+X" + n
                        + "+Y" + n + "+Z" + n + "+AA" + n + "+AB" + n + "+AC" + n + "+AD" + n + ")", bank);
                rowIdx++;
            }

            sh.setColumnWidth(0, 9 * 256);
            sh.setColumnWidth(1, 26 * 256);
            sh.setColumnWidth(2, 38 * 256);
            sh.setColumnWidth(3, 18 * 256);
            for (int c = 4; c < 9; c++) sh.setColumnWidth(c, 12 * 256);
            for (int c = 9; c < 18; c++) sh.setColumnWidth(c, 11 * 256);
            for (int c = 18; c < 30; c++) sh.setColumnWidth(c, 7 * 256);
            sh.setColumnWidth(30, 14 * 256);
            sh.createFreezePane(2, 2);
            wb.setForceFormulaRecalculation(true);
            wb.write(out);
            return out.toByteArray();
        }
    }

    private static void border(CellStyle s) {
        s.setBorderBottom(BorderStyle.THIN);
        s.setBorderTop(BorderStyle.THIN);
        s.setBorderLeft(BorderStyle.THIN);
        s.setBorderRight(BorderStyle.THIN);
    }

    private static void text(Row r, int c, String v, CellStyle s) {
        Cell cell = r.createCell(c);
        cell.setCellValue(v == null ? "" : v);
        cell.setCellStyle(s);
    }

    private static void date(Row r, int c, LocalDate d, CellStyle s) {
        Cell cell = r.createCell(c);
        if (d != null) cell.setCellValue(d);
        cell.setCellStyle(s);
    }

    private static void formula(Row r, int c, String f, CellStyle s) {
        Cell cell = r.createCell(c);
        cell.setCellFormula(f);
        cell.setCellStyle(s);
    }

    // ------------------------------------------------------------------ import

    @Transactional
    public Map<String, Object> importFile(InputStream in, Long exerciceId, boolean replace) throws IOException {
        int created = 0, updated = 0, lignes = 0;
        Exercice x = exerciceId == null ? null : conges.exercice(exerciceId);
        List<Map<String, Object>> apercu = new java.util.ArrayList<>();
        boolean cleared = false;

        try (Workbook wb = WorkbookFactory.create(in)) {
            Sheet sh = wb.getSheetAt(0);
            DataFormatter fmt = new DataFormatter();
            int headerRow = -1;
            for (int i = 0; i <= Math.min(sh.getLastRowNum(), 20); i++) {
                Row r = sh.getRow(i);
                if (r != null && "MAT".equalsIgnoreCase(fmt.formatCellValue(r.getCell(0)).trim())) { headerRow = i; break; }
            }
            if (headerRow < 0) throw ApiErrors.bad("Colonne \"MAT\" introuvable : le fichier ne respecte pas le format de l'état de congé");

            for (int i = headerRow + 1; i <= sh.getLastRowNum(); i++) {
                Row r = sh.getRow(i);
                if (r == null) continue;
                String mat = matricule(r.getCell(0), fmt);
                String nom = fmt.formatCellValue(r.getCell(1)).trim();
                if (mat.isEmpty() && nom.isEmpty()) continue;

                LocalDate g = dateOf(r.getCell(6)), h = dateOf(r.getCell(7)), dx = dateOf(r.getCell(8));
                if (x == null) {
                    int annee = dx != null ? dx.getYear() : (h != null ? h.getYear() : LocalDate.now().getYear());
                    x = exercices.findByAnnee(annee).orElseGet(() -> exercices.save(new Exercice(annee,
                            g != null ? g : LocalDate.of(annee - 1, 12, 31),
                            h != null ? h : LocalDate.of(annee, 1, 1),
                            dx != null ? dx : LocalDate.of(annee, 12, 31), false)));
                } else if (lignes == 0 && (g != null || h != null || dx != null)) {
                    if (g != null) x.setDateCloture(g);
                    if (h != null) x.setDateReference(h);
                    if (dx != null) x.setDateExercice(dx);
                    x = exercices.save(x);
                }

                if (replace && !cleared) {
                    records.deleteByExerciceId(x.getId());
                    cleared = true;
                }

                if (mat.isEmpty()) mat = String.format("%06d", employees.count() + 1);
                final String m = mat;
                Employee e = employees.findByMatricule(m).orElse(null);
                if (e == null) { e = new Employee(); e.setMatricule(m); created++; } else updated++;
                if (!nom.isEmpty()) e.setNomPrenom(nom.toUpperCase());
                String srv = fmt.formatCellValue(r.getCell(2)).trim();
                String fct = fmt.formatCellValue(r.getCell(3)).trim();
                if (!srv.isEmpty()) e.setDepartement(refs.resolveDepartement(null, srv));
                if (!fct.isEmpty()) e.setFonction(refs.resolveFonction(null, fct));
                LocalDate anc = dateOf(r.getCell(4)), emb = dateOf(r.getCell(5));
                if (anc != null) e.setDateAnciennete(anc);
                if (emb != null) e.setDateEmbauche(emb);
                e = employees.save(e);

                final Exercice ex = x;
                final Employee emp = e;
                CongeRecord rec = records.findByEmployeeIdAndExerciceId(e.getId(), x.getId()).orElseGet(() -> {
                    CongeRecord nr = new CongeRecord();
                    nr.setEmployee(emp);
                    nr.setExercice(ex);
                    return nr;
                });
                double[] mois = new double[12];
                double totalPris = 0;
                for (int k = 0; k < 12; k++) {
                    mois[k] = numberOf(r.getCell(18 + k));
                    totalPris += mois[k];
                }
                rec.setMois(mois);
                records.save(rec);
                lignes++;

                if (apercu.size() < 6) {
                    Map<String, Object> rowPreview = new LinkedHashMap<>();
                    rowPreview.put("matricule", e.getMatricule());
                    rowPreview.put("nomPrenom", e.getNomPrenom());
                    rowPreview.put("service", e.getDepartement() != null ? e.getDepartement().getNom() : "—");
                    rowPreview.put("fonction", e.getFonction() != null ? e.getFonction().getNom() : "—");
                    rowPreview.put("totalPris", totalPris);
                    apercu.add(rowPreview);
                }
            }
        }
        Map<String, Object> res = new LinkedHashMap<>();
        res.put("lignes", lignes);
        res.put("crees", created);
        res.put("misAJour", updated);
        res.put("exerciceId", x == null ? null : x.getId());
        res.put("exerciceAnnee", x == null ? null : x.getAnnee());
        res.put("apercu", apercu);
        return res;
    }

    private static String matricule(Cell c, DataFormatter fmt) {
        if (c == null) return "";
        if (c.getCellType() == CellType.NUMERIC) return String.format("%06d", (long) c.getNumericCellValue());
        return fmt.formatCellValue(c).trim();
    }

    private static LocalDate dateOf(Cell c) {
        if (c == null) return null;
        try {
            if (c.getCellType() == CellType.NUMERIC || (c.getCellType() == CellType.FORMULA && c.getCachedFormulaResultType() == CellType.NUMERIC)) {
                return DateUtil.getLocalDateTime(c.getNumericCellValue()).toLocalDate();
            }
            if (c.getCellType() == CellType.STRING) {
                String s = c.getStringCellValue().trim();
                if (s.matches("\\d{2}/\\d{2}/\\d{4}")) {
                    String[] p = s.split("/");
                    return LocalDate.of(Integer.parseInt(p[2]), Integer.parseInt(p[1]), Integer.parseInt(p[0]));
                }
                if (s.matches("\\d{4}-\\d{2}-\\d{2}")) return LocalDate.parse(s);
            }
        } catch (Exception ignored) { }
        return null;
    }

    private static double numberOf(Cell c) {
        if (c == null) return 0;
        try {
            if (c.getCellType() == CellType.NUMERIC) return c.getNumericCellValue();
            if (c.getCellType() == CellType.FORMULA && c.getCachedFormulaResultType() == CellType.NUMERIC) return c.getNumericCellValue();
            if (c.getCellType() == CellType.STRING && !c.getStringCellValue().isBlank())
                return Double.parseDouble(c.getStringCellValue().trim().replace(',', '.'));
        } catch (Exception ignored) { }
        return 0;
    }
}
