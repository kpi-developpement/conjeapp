package ma.kyntus.conge.web;

import ma.kyntus.conge.domain.Departement;
import ma.kyntus.conge.domain.Exercice;
import ma.kyntus.conge.domain.Fonction;
import ma.kyntus.conge.repository.*;
import ma.kyntus.conge.service.ReferenceService;
import ma.kyntus.conge.web.dto.Dtos.*;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/** Référentiels : Services, Fonctions, Exercices. */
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
                               ExerciceRepository exercices, CongeRecordRepository records, ReferenceService refs) {
        this.departements = departements;
        this.fonctions = fonctions;
        this.employees = employees;
        this.exercices = exercices;
        this.records = records;
        this.refs = refs;
    }

    // -------------------------------------------------------------- services

    @GetMapping("/departements")
    public List<RefDto> departements() {
        return departements.findAll(Sort.by("nom")).stream().map(d -> RefDto.of(d, employees.countByDepartement(d))).toList();
    }

    @PostMapping("/departements")
    @ResponseStatus(HttpStatus.CREATED)
    public RefDto createDepartement(@RequestBody RefInput in) {
        if (in.nom() == null || in.nom().isBlank()) throw ApiErrors.bad("Nom obligatoire");
        if (departements.findByNomIgnoreCase(in.nom().trim()).isPresent()) throw ApiErrors.conflict("Ce service existe déjà");
        Departement d = departements.save(new Departement(in.nom().trim(), in.couleur() != null ? in.couleur() : refs.nextColor()));
        return RefDto.of(d, 0);
    }

    @PutMapping("/departements/{id}")
    public RefDto updateDepartement(@PathVariable Long id, @RequestBody RefInput in) {
        Departement d = departements.findById(id).orElseThrow(() -> ApiErrors.notFound("Service"));
        if (in.nom() != null && !in.nom().isBlank()) d.setNom(in.nom().trim());
        if (in.couleur() != null) d.setCouleur(in.couleur());
        d = departements.save(d);
        return RefDto.of(d, employees.countByDepartement(d));
    }

    @DeleteMapping("/departements/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteDepartement(@PathVariable Long id) {
        Departement d = departements.findById(id).orElseThrow(() -> ApiErrors.notFound("Service"));
        if (employees.countByDepartement(d) > 0) throw ApiErrors.conflict("Service utilisé par des collaborateurs");
        departements.delete(d);
    }

    // -------------------------------------------------------------- fonctions

    @GetMapping("/fonctions")
    public List<RefDto> fonctions() {
        return fonctions.findAll(Sort.by("nom")).stream().map(f -> RefDto.of(f, employees.countByFonction(f))).toList();
    }

    @PostMapping("/fonctions")
    @ResponseStatus(HttpStatus.CREATED)
    public RefDto createFonction(@RequestBody RefInput in) {
        if (in.nom() == null || in.nom().isBlank()) throw ApiErrors.bad("Nom obligatoire");
        if (fonctions.findByNomIgnoreCase(in.nom().trim()).isPresent()) throw ApiErrors.conflict("Cette fonction existe déjà");
        return RefDto.of(fonctions.save(new Fonction(in.nom().trim())), 0);
    }

    @PutMapping("/fonctions/{id}")
    public RefDto updateFonction(@PathVariable Long id, @RequestBody RefInput in) {
        Fonction f = fonctions.findById(id).orElseThrow(() -> ApiErrors.notFound("Fonction"));
        if (in.nom() != null && !in.nom().isBlank()) f.setNom(in.nom().trim());
        f = fonctions.save(f);
        return RefDto.of(f, employees.countByFonction(f));
    }

    @DeleteMapping("/fonctions/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteFonction(@PathVariable Long id) {
        Fonction f = fonctions.findById(id).orElseThrow(() -> ApiErrors.notFound("Fonction"));
        if (employees.countByFonction(f) > 0) throw ApiErrors.conflict("Fonction utilisée par des collaborateurs");
        fonctions.delete(f);
    }

    // -------------------------------------------------------------- exercices

    @GetMapping("/exercices")
    public List<ExerciceDto> exercices() {
        return exercices.findAllByOrderByAnneeDesc().stream().map(ExerciceDto::of).toList();
    }

    @PostMapping("/exercices")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public ExerciceDto createExercice(@RequestBody ExerciceInput in) {
        if (in.annee() == null) throw ApiErrors.bad("Année obligatoire");
        if (exercices.findByAnnee(in.annee()).isPresent()) throw ApiErrors.conflict("Exercice " + in.annee() + " existe déjà");
        int a = in.annee();
        Exercice x = new Exercice(a,
                in.dateCloture() != null ? in.dateCloture() : java.time.LocalDate.of(a - 1, 12, 31),
                in.dateReference() != null ? in.dateReference() : java.time.LocalDate.of(a, 1, 1),
                in.dateExercice() != null ? in.dateExercice() : java.time.LocalDate.of(a, 12, 31),
                Boolean.TRUE.equals(in.actif()));
        if (x.isActif()) deactivateAll();
        return ExerciceDto.of(exercices.save(x));
    }

    @PutMapping("/exercices/{id}")
    @Transactional
    public ExerciceDto updateExercice(@PathVariable Long id, @RequestBody ExerciceInput in) {
        Exercice x = exercices.findById(id).orElseThrow(() -> ApiErrors.notFound("Exercice"));
        if (in.dateCloture() != null) x.setDateCloture(in.dateCloture());
        if (in.dateReference() != null) x.setDateReference(in.dateReference());
        if (in.dateExercice() != null) x.setDateExercice(in.dateExercice());
        if (Boolean.TRUE.equals(in.actif()) && !x.isActif()) {
            deactivateAll();
            x.setActif(true);
        }
        return ExerciceDto.of(exercices.save(x));
    }

    @DeleteMapping("/exercices/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void deleteExercice(@PathVariable Long id) {
        Exercice x = exercices.findById(id).orElseThrow(() -> ApiErrors.notFound("Exercice"));
        if (x.isActif()) throw ApiErrors.conflict("Impossible de supprimer l'exercice actif");
        records.deleteByExerciceId(id);
        exercices.delete(x);
    }

    private void deactivateAll() {
        exercices.findAll().forEach(e -> { e.setActif(false); exercices.save(e); });
    }
}
