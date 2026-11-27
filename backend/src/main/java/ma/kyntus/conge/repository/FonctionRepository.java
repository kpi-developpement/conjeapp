package ma.kyntus.conge.repository;

import ma.kyntus.conge.domain.Fonction;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface FonctionRepository extends JpaRepository<Fonction, Long> {
    Optional<Fonction> findByNomIgnoreCase(String nom);
}
