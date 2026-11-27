package ma.kyntus.conge.repository;

import ma.kyntus.conge.domain.Departement;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface DepartementRepository extends JpaRepository<Departement, Long> {
    Optional<Departement> findByNomIgnoreCase(String nom);
}
