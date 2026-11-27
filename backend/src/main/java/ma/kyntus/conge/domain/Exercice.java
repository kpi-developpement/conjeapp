package ma.kyntus.conge.domain;

import jakarta.persistence.*;

import java.time.LocalDate;

/**
 * Paramètres d'un exercice de congé. Correspond aux colonnes "date" communes du fichier Excel :
 * <ul>
 *   <li>G  (sans titre) : date de clôture de l'exercice précédent (ex : 31/12/2025)</li>
 *   <li>H  AUJOURDHUI   : date de référence du calcul (ex : 01/01/2026)</li>
 *   <li>I  DATE D EXERC : date de fin d'exercice (ex : 31/12/2026)</li>
 * </ul>
 */
@Entity
@Table(name = "exercices")
public class Exercice {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private Integer annee;

    private LocalDate dateCloture;
    private LocalDate dateReference;
    private LocalDate dateExercice;

    @Column(nullable = false)
    private boolean actif;

    public Exercice() {}

    public Exercice(Integer annee, LocalDate dateCloture, LocalDate dateReference, LocalDate dateExercice, boolean actif) {
        this.annee = annee;
        this.dateCloture = dateCloture;
        this.dateReference = dateReference;
        this.dateExercice = dateExercice;
        this.actif = actif;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Integer getAnnee() { return annee; }
    public void setAnnee(Integer annee) { this.annee = annee; }
    public LocalDate getDateCloture() { return dateCloture; }
    public void setDateCloture(LocalDate dateCloture) { this.dateCloture = dateCloture; }
    public LocalDate getDateReference() { return dateReference; }
    public void setDateReference(LocalDate dateReference) { this.dateReference = dateReference; }
    public LocalDate getDateExercice() { return dateExercice; }
    public void setDateExercice(LocalDate dateExercice) { this.dateExercice = dateExercice; }
    public boolean isActif() { return actif; }
    public void setActif(boolean actif) { this.actif = actif; }
}
