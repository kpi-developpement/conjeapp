package ma.kyntus.conge.service;

import ma.kyntus.conge.domain.Employee;
import ma.kyntus.conge.repository.CongeRecordRepository;
import ma.kyntus.conge.repository.EmployeeRepository;
import ma.kyntus.conge.web.ApiErrors;
import ma.kyntus.conge.web.dto.Dtos.EmployeeInput;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class EmployeeService {

    private final EmployeeRepository employees;
    private final CongeRecordRepository records;
    private final ReferenceService refs;

    public EmployeeService(EmployeeRepository employees, CongeRecordRepository records, ReferenceService refs) {
        this.employees = employees;
        this.records = records;
        this.refs = refs;
    }

    public List<Employee> all() {
        return employees.findAll(Sort.by("matricule"));
    }

    public Employee get(Long id) {
        return employees.findById(id).orElseThrow(() -> ApiErrors.notFound("Collaborateur"));
    }

    @Transactional
    public Employee create(EmployeeInput in) {
        String mat = in.matricule() == null || in.matricule().isBlank() ? nextMatricule() : in.matricule().trim();
        if (employees.existsByMatricule(mat)) throw ApiErrors.conflict("Le matricule " + mat + " existe déjà");
        Employee e = new Employee();
        e.setMatricule(mat);
        apply(e, in);
        return employees.save(e);
    }

    @Transactional
    public Employee update(Long id, EmployeeInput in) {
        Employee e = get(id);
        if (in.matricule() != null && !in.matricule().isBlank() && !in.matricule().trim().equals(e.getMatricule())) {
            if (employees.existsByMatricule(in.matricule().trim())) throw ApiErrors.conflict("Le matricule existe déjà");
            e.setMatricule(in.matricule().trim());
        }
        apply(e, in);
        return employees.save(e);
    }

    @Transactional
    public void delete(Long id) {
        records.deleteByEmployeeId(id);
        employees.deleteById(id);
    }

    /** Matricule suivant au format 000001, 000002... */
    public String nextMatricule() {
        int max = employees.findAll().stream()
                .map(Employee::getMatricule)
                .filter(m -> m.matches("\\d+"))
                .mapToInt(Integer::parseInt).max().orElse(0);
        return String.format("%06d", max + 1);
    }

    private void apply(Employee e, EmployeeInput in) {
        if (in.nomPrenom() == null || in.nomPrenom().isBlank()) throw ApiErrors.bad("Le nom et prénom est obligatoire");
        e.setNomPrenom(in.nomPrenom().trim().toUpperCase());
        e.setDepartement(refs.resolveDepartement(in.departementId(), in.departementNom()));
        e.setFonction(refs.resolveFonction(in.fonctionId(), in.fonctionNom()));
        e.setDateAnciennete(in.dateAnciennete());
        e.setDateEmbauche(in.dateEmbauche());
        e.setEmail(in.email());
        e.setTelephone(in.telephone());
        if (in.actif() != null) e.setActif(in.actif());
    }
}
