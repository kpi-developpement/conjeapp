package ma.kyntus.conge.repository;

import ma.kyntus.conge.domain.Departement;
import ma.kyntus.conge.domain.Employee;
import ma.kyntus.conge.domain.Fonction;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface EmployeeRepository extends JpaRepository<Employee, Long> {
    Optional<Employee> findByMatricule(String matricule);
    boolean existsByMatricule(String matricule);
    Optional<Employee> findFirstByNomPrenomIgnoreCase(String nomPrenom);
    long countByDepartement(Departement d);
    long countByFonction(Fonction f);
}
