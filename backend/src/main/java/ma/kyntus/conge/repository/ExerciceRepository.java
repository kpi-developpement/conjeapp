package ma.kyntus.conge.repository;

import ma.kyntus.conge.domain.Exercice;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ExerciceRepository extends JpaRepository<Exercice, Long> {
    Optional<Exercice> findFirstByActifTrue();
    Optional<Exercice> findByAnnee(Integer annee);
    List<Exercice> findAllByOrderByAnneeDesc();
}
