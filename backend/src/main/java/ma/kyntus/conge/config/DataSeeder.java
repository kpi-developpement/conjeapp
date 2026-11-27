package ma.kyntus.conge.config;

import ma.kyntus.conge.domain.*;
import ma.kyntus.conge.repository.*;
import ma.kyntus.conge.service.ReferenceService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.Random;

/** Initialise l'exercice 2026 (paramètres du fichier Excel) + la ligne d'origine + données de démo optionnelles. */
@Component
public class DataSeeder implements CommandLineRunner {

    private final ExerciceRepository exercices;
    private final EmployeeRepository employees;
    private final CongeRecordRepository records;
    private final ReferenceService refs;

    @Value("${app.seed-demo:true}")
    private boolean seedDemo;

    public DataSeeder(ExerciceRepository exercices, EmployeeRepository employees, CongeRecordRepository records, ReferenceService refs) {
        this.exercices = exercices;
        this.employees = employees;
        this.records = records;
        this.refs = refs;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (exercices.count() > 0 || employees.count() > 0) return;

        Exercice x = exercices.save(new Exercice(2026,
                LocalDate.of(2025, 12, 31), LocalDate.of(2026, 1, 1), LocalDate.of(2026, 12, 31), true));

        // Ligne exacte du fichier Excel
        Employee hala = emp("000001", "MEACH HALA", "Pôle client / Gestion du retard/satcli", "Pilote CA",
                LocalDate.of(2024, 12, 9), LocalDate.of(2025, 5, 1));
        rec(hala, x, new double[]{0, 0, 0, 2, 0, 0, 1, 0, 0, 0, 0, 0});

        if (!seedDemo) return;

        String[][] demo = {
                {"ALAOUI YASSINE", "Pôle client / Gestion du retard/satcli", "Pilote CA"},
                {"BENNANI SARA", "Pôle client / Gestion du retard/satcli", "Pilote CA"},
                {"EL IDRISSI OMAR", "Pôle technique / Supervision réseau", "Pilote Technique"},
                {"TAZI KHADIJA", "Pôle technique / Supervision réseau", "Superviseur"},
                {"CHRAIBI MEHDI", "Pôle client / Gestion du retard/satcli", "Superviseur"},
                {"BERRADA NADIA", "Ressources humaines", "Chargée RH"},
                {"FASSI AMINE", "Pôle technique / Déploiement", "Pilote Technique"},
                {"OUAZZANI IMANE", "Pôle client / Back office", "Pilote CA"},
                {"KETTANI HAMZA", "Pôle technique / Déploiement", "Chef de projet"},
                {"LAHLOU SALMA", "Finance & Comptabilité", "Comptable"},
                {"SQALLI REDA", "Pôle client / Back office", "Pilote CA"},
                {"BENJELLOUN ZINEB", "Direction", "Responsable de site"},
        };
        Random rnd = new Random(42);
        for (int i = 0; i < demo.length; i++) {
            LocalDate emb = LocalDate.of(2014 + rnd.nextInt(11), 1 + rnd.nextInt(12), 1 + rnd.nextInt(27));
            LocalDate anc = emb.minusMonths(rnd.nextInt(30));
            Employee e = emp(String.format("%06d", i + 2), demo[i][0], demo[i][1], demo[i][2], anc, emb);
            double[] m = new double[12];
            for (int k = 0; k < 11; k++) if (rnd.nextDouble() < 0.35) m[k] = 1 + rnd.nextInt(5);
            if (rnd.nextDouble() < 0.6) m[6] += 5 + rnd.nextInt(6); // été
            if (rnd.nextDouble() < 0.4) m[7] += 3 + rnd.nextInt(8);
            rec(e, x, m);
        }
    }

    private Employee emp(String mat, String nom, String service, String fonction, LocalDate anc, LocalDate emb) {
        Employee e = new Employee();
        e.setMatricule(mat);
        e.setNomPrenom(nom);
        e.setDepartement(refs.resolveDepartement(null, service));
        e.setFonction(refs.resolveFonction(null, fonction));
        e.setDateAnciennete(anc);
        e.setDateEmbauche(emb);
        e.setEmail(nom.toLowerCase().replace(' ', '.') + "@kyntus.ma");
        return employees.save(e);
    }

    private void rec(Employee e, Exercice x, double[] mois) {
        CongeRecord r = new CongeRecord();
        r.setEmployee(e);
        r.setExercice(x);
        r.setMois(mois);
        records.save(r);
    }
}
