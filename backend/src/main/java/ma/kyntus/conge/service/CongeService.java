package ma.kyntus.conge.service;

import ma.kyntus.conge.domain.CongeRecord;
import ma.kyntus.conge.domain.Employee;
import ma.kyntus.conge.domain.Exercice;
import ma.kyntus.conge.repository.CongeRecordRepository;
import ma.kyntus.conge.repository.EmployeeRepository;
import ma.kyntus.conge.repository.ExerciceRepository;
import ma.kyntus.conge.web.ApiErrors;
import ma.kyntus.conge.web.dto.Dtos.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class CongeService {

    public static final String[] MOIS = {"JAN", "FÉV", "MAR", "AVR", "MAI", "JUI", "JUIL", "AOÛ", "SEP", "OCT", "NOV", "DÉC"};

    private final CongeRecordRepository records;
    private final EmployeeRepository employees;
    private final ExerciceRepository exercices;

    public CongeService(CongeRecordRepository records, EmployeeRepository employees, ExerciceRepository exercices) {
        this.records = records;
        this.employees = employees;
        this.exercices = exercices;
    }

    // ------------------------------------------------------------------ exercices

    public Exercice exercice(Long id) {
        if (id == null) return exercices.findFirstByActifTrue()
                .or(() -> exercices.findAllByOrderByAnneeDesc().stream().findFirst())
                .orElseThrow(() -> ApiErrors.notFound("Exercice"));
        return exercices.findById(id).orElseThrow(() -> ApiErrors.notFound("Exercice"));
    }

    // ------------------------------------------------------------------ lignes

    public CongeCalculator.Result calc(CongeRecord r) {
        Employee e = r.getEmployee();
        Exercice x = r.getExercice();
        return CongeCalculator.compute(new CongeCalculator.Input(
                e.getDateAnciennete(), e.getDateEmbauche(), x.getDateReference(), x.getDateExercice(),
                LocalDate.now(), r.getMois()));
    }

    public CongeRowDto toDto(CongeRecord r) {
        return new CongeRowDto(r.getId(), r.getExercice().getId(), EmployeeDto.of(r.getEmployee()),
                r.getMois(), r.getNote(), calc(r));
    }

    public List<CongeRowDto> rows(Long exerciceId) {
        Exercice x = exercice(exerciceId);
        return records.findByExerciceIdOrderByEmployeeMatriculeAsc(x.getId()).stream().map(this::toDto).toList();
    }

    @Transactional
    public CongeRowDto create(CongeCreate in) {
        Exercice x = exercice(in.exerciceId());
        if (in.employeeId() == null) throw ApiErrors.bad("Collaborateur obligatoire");
        Employee e = employees.findById(in.employeeId()).orElseThrow(() -> ApiErrors.notFound("Collaborateur"));
        if (records.existsByEmployeeIdAndExerciceId(e.getId(), x.getId()))
            throw ApiErrors.conflict(e.getNomPrenom() + " est déjà dans l'état de congé " + x.getAnnee());
        CongeRecord r = new CongeRecord();
        r.setEmployee(e);
        r.setExercice(x);
        return toDto(records.save(r));
    }

    @Transactional
    public CongeRowDto update(Long id, CongeUpdate in) {
        CongeRecord r = records.findById(id).orElseThrow(() -> ApiErrors.notFound("Ligne"));
        if (in.employeeId() != null && !in.employeeId().equals(r.getEmployee().getId())) {
            if (records.existsByEmployeeIdAndExerciceId(in.employeeId(), r.getExercice().getId()))
                throw ApiErrors.conflict("Ce collaborateur est déjà présent dans cet exercice");
            r.setEmployee(employees.findById(in.employeeId()).orElseThrow(() -> ApiErrors.notFound("Collaborateur")));
        }
        if (in.mois() != null) {
            validate(in.mois());
            r.setMois(in.mois());
        }
        if (in.note() != null) r.setNote(in.note());
        return toDto(records.save(r));
    }

    @Transactional
    public CongeRowDto patchMois(Long id, int index, double value) {
        if (index < 0 || index > 11) throw ApiErrors.bad("Mois invalide");
        if (value < 0 || value > 31) throw ApiErrors.bad("Valeur entre 0 et 31 jours");
        CongeRecord r = records.findById(id).orElseThrow(() -> ApiErrors.notFound("Ligne"));
        r.setMoisAt(index, value);
        return toDto(records.save(r));
    }

    @Transactional
    public void delete(Long id) {
        records.deleteById(id);
    }

    /** Ajoute tous les collaborateurs actifs absents de l'exercice. */
    @Transactional
    public int addAllEmployees(Long exerciceId) {
        Exercice x = exercice(exerciceId);
        int n = 0;
        for (Employee e : employees.findAll()) {
            if (e.isActif() && !records.existsByEmployeeIdAndExerciceId(e.getId(), x.getId())) {
                CongeRecord r = new CongeRecord();
                r.setEmployee(e);
                r.setExercice(x);
                records.save(r);
                n++;
            }
        }
        return n;
    }

    private void validate(double[] m) {
        if (m.length != 12) throw ApiErrors.bad("12 mois attendus");
        for (double v : m) if (v < 0 || v > 31) throw ApiErrors.bad("Valeur entre 0 et 31 jours");
    }

    // ------------------------------------------------------------------ dashboard

    public Map<String, Object> dashboard(Long exerciceId) {
        Exercice x = exercice(exerciceId);
        List<CongeRowDto> rows = rows(x.getId());

        double totalPris = 0, totalBanque = 0, totalDroit = 0, totalReliquat = 0, totalAncien = 0, sumAnciennete = 0;
        int negatifs = 0, nAnc = 0;
        double[] parMois = new double[12];
        for (CongeRowDto r : rows) {
            var c = r.calc();
            totalPris += c.totalPris();
            if (c.banque() != null) { totalBanque += c.banque(); if (c.banque() < 0) negatifs++; }
            if (c.droit() != null) totalDroit += c.droit();
            if (c.reliquat() != null) totalReliquat += c.reliquat();
            if (c.ancien() != null) totalAncien += c.ancien();
            if (c.ancienDec() != null) { sumAnciennete += c.ancienDec(); nAnc++; }
            for (int i = 0; i < 12; i++) parMois[i] += r.mois()[i];
        }

        Map<String, Object> kpis = new LinkedHashMap<>();
        kpis.put("effectif", employees.findAll().stream().filter(Employee::isActif).count());
        kpis.put("lignes", rows.size());
        kpis.put("totalPris", totalPris);
        kpis.put("totalBanque", totalBanque);
        kpis.put("totalDroit", totalDroit);
        kpis.put("totalReliquat", totalReliquat);
        kpis.put("totalAncien", totalAncien);
        kpis.put("moyenneBanque", rows.isEmpty() ? 0 : totalBanque / rows.size());
        kpis.put("ancienneteMoyenne", nAnc == 0 ? 0 : sumAnciennete / nAnc);
        kpis.put("soldesNegatifs", negatifs);
        double acquis = totalReliquat + totalAncien;
        kpis.put("tauxConsommation", acquis <= 0 ? 0 : totalPris / acquis);

        List<Map<String, Object>> mois = new ArrayList<>();
        for (int i = 0; i < 12; i++) mois.add(Map.of("mois", MOIS[i], "jours", parMois[i]));

        Map<String, List<CongeRowDto>> byService = rows.stream().collect(Collectors.groupingBy(
                r -> Optional.ofNullable(r.employee().departement()).orElse("Sans service"), LinkedHashMap::new, Collectors.toList()));
        List<Map<String, Object>> services = new ArrayList<>();
        byService.forEach((s, list) -> {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("service", s);
            m.put("couleur", Optional.ofNullable(list.get(0).employee().departementCouleur()).orElse("#64748b"));
            m.put("effectif", list.size());
            m.put("pris", list.stream().mapToDouble(r -> r.calc().totalPris()).sum());
            m.put("banque", list.stream().mapToDouble(r -> Optional.ofNullable(r.calc().banque()).orElse(0d)).sum());
            services.add(m);
        });

        Map<String, Long> byFonction = rows.stream().collect(Collectors.groupingBy(
                r -> Optional.ofNullable(r.employee().fonction()).orElse("Sans fonction"), TreeMap::new, Collectors.counting()));
        List<Map<String, Object>> fonctions = byFonction.entrySet().stream()
                .map(en -> Map.<String, Object>of("fonction", en.getKey(), "effectif", en.getValue())).toList();

        String[] labels = {"< 5 ans", "5 – 10 ans", "11 – 15 ans", "16 – 20 ans", "21 – 25 ans", "26 ans +"};
        int[] buckets = new int[6];
        for (CongeRowDto r : rows) {
            Double l = r.calc().ancienDec();
            if (l == null) continue;
            int b = l < 5 ? 0 : l < 11 ? 1 : l < 16 ? 2 : l < 21 ? 3 : l < 26 ? 4 : 5;
            buckets[b]++;
        }
        List<Map<String, Object>> anciennete = new ArrayList<>();
        for (int i = 0; i < 6; i++) anciennete.add(Map.of("tranche", labels[i], "effectif", buckets[i]));

        Comparator<CongeRowDto> byBanque = Comparator.comparingDouble(r -> Optional.ofNullable(r.calc().banque()).orElse(0d));
        List<Map<String, Object>> top = rows.stream().sorted(byBanque.reversed()).limit(6).map(this::mini).toList();
        List<Map<String, Object>> low = rows.stream().sorted(byBanque).limit(6).map(this::mini).toList();

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("exercice", ExerciceDto.of(x));
        out.put("kpis", kpis);
        out.put("parMois", mois);
        out.put("parService", services);
        out.put("parFonction", fonctions);
        out.put("anciennete", anciennete);
        out.put("topBanque", top);
        out.put("soldesFaibles", low);
        return out;
    }

    private Map<String, Object> mini(CongeRowDto r) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", r.id());
        m.put("matricule", r.employee().matricule());
        m.put("nomPrenom", r.employee().nomPrenom());
        m.put("fonction", r.employee().fonction());
        m.put("service", r.employee().departement());
        m.put("couleur", r.employee().departementCouleur());
        m.put("banque", r.calc().banque());
        m.put("pris", r.calc().totalPris());
        return m;
    }
}
