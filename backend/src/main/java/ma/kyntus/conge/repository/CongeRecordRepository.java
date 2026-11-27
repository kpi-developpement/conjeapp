package ma.kyntus.conge.repository;

import ma.kyntus.conge.domain.CongeRecord;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

public interface CongeRecordRepository extends JpaRepository<CongeRecord, Long> {
    List<CongeRecord> findByExerciceIdOrderByEmployeeMatriculeAsc(Long exerciceId);
    Optional<CongeRecord> findByEmployeeIdAndExerciceId(Long employeeId, Long exerciceId);
    boolean existsByEmployeeIdAndExerciceId(Long employeeId, Long exerciceId);

    @Transactional
    void deleteByEmployeeId(Long employeeId);

    @Transactional
    void deleteByExerciceId(Long exerciceId);
}
