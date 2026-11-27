package ma.kyntus.conge.web.dto;

import ma.kyntus.conge.domain.*;
import ma.kyntus.conge.service.CongeCalculator;

import java.time.LocalDate;

public final class Dtos {
    private Dtos() {}

    public record RefDto(Long id, String nom, String couleur, long usage) {
        public static RefDto of(Departement d, long usage) { return new RefDto(d.getId(), d.getNom(), d.getCouleur(), usage); }
        public static RefDto of(Fonction f, long usage) { return new RefDto(f.getId(), f.getNom(), null, usage); }
    }

    public record RefInput(String nom, String couleur) {}

    public record EmployeeDto(Long id, String matricule, String nomPrenom,
                              Long departementId, String departement, String departementCouleur,
                              Long fonctionId, String fonction,
                              LocalDate dateAnciennete, LocalDate dateEmbauche,
                              String email, String telephone, boolean actif) {
        public static EmployeeDto of(Employee e) {
            Departement d = e.getDepartement();
            Fonction f = e.getFonction();
            return new EmployeeDto(e.getId(), e.getMatricule(), e.getNomPrenom(),
                    d == null ? null : d.getId(), d == null ? null : d.getNom(), d == null ? null : d.getCouleur(),
                    f == null ? null : f.getId(), f == null ? null : f.getNom(),
                    e.getDateAnciennete(), e.getDateEmbauche(), e.getEmail(), e.getTelephone(), e.isActif());
        }
    }

    /** departement / fonction peuvent être passés par id OU par nom (création à la volée). */
    public record EmployeeInput(String matricule, String nomPrenom,
                                Long departementId, String departementNom,
                                Long fonctionId, String fonctionNom,
                                LocalDate dateAnciennete, LocalDate dateEmbauche,
                                String email, String telephone, Boolean actif) {}

    public record ExerciceDto(Long id, Integer annee, LocalDate dateCloture, LocalDate dateReference,
                              LocalDate dateExercice, boolean actif) {
        public static ExerciceDto of(Exercice x) {
            return new ExerciceDto(x.getId(), x.getAnnee(), x.getDateCloture(), x.getDateReference(), x.getDateExercice(), x.isActif());
        }
    }

    public record ExerciceInput(Integer annee, LocalDate dateCloture, LocalDate dateReference,
                                LocalDate dateExercice, Boolean actif) {}

    public record CongeRowDto(Long id, Long exerciceId, EmployeeDto employee, double[] mois, String note,
                              CongeCalculator.Result calc) {}

    public record CongeCreate(Long employeeId, Long exerciceId) {}

    public record CongeUpdate(Long employeeId, double[] mois, String note) {}

    public record MoisPatch(double value) {}
}
