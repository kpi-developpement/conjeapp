package ma.kyntus.conge.service;

import ma.kyntus.conge.domain.Departement;
import ma.kyntus.conge.domain.Fonction;
import ma.kyntus.conge.repository.DepartementRepository;
import ma.kyntus.conge.repository.FonctionRepository;
import ma.kyntus.conge.web.ApiErrors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ReferenceService {

    private static final String[] PALETTE = {
            "#1f55f0", "#0ea5e9", "#6366f1", "#14b8a6", "#f59e0b", "#0b1f5c", "#38bdf8", "#10b981", "#8b5cf6", "#f43f5e"
    };

    private final DepartementRepository departements;
    private final FonctionRepository fonctions;

    public ReferenceService(DepartementRepository departements, FonctionRepository fonctions) {
        this.departements = departements;
        this.fonctions = fonctions;
    }

    @Transactional
    public Departement resolveDepartement(Long id, String nom) {
        if (id != null) return departements.findById(id).orElseThrow(() -> ApiErrors.notFound("Service"));
        if (nom == null || nom.isBlank()) return null;
        String n = nom.trim();
        return departements.findByNomIgnoreCase(n).orElseGet(() ->
                departements.save(new Departement(n, PALETTE[(int) (departements.count() % PALETTE.length)])));
    }

    @Transactional
    public Fonction resolveFonction(Long id, String nom) {
        if (id != null) return fonctions.findById(id).orElseThrow(() -> ApiErrors.notFound("Fonction"));
        if (nom == null || nom.isBlank()) return null;
        String n = nom.trim();
        return fonctions.findByNomIgnoreCase(n).orElseGet(() -> fonctions.save(new Fonction(n)));
    }

    public String nextColor() {
        return PALETTE[(int) (departements.count() % PALETTE.length)];
    }
}
