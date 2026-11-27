package ma.kyntus.conge.domain;

import jakarta.persistence.*;

/** Colonne "FONCTION" du fichier Excel (ex : Pilote CA). */
@Entity
@Table(name = "fonctions")
public class Fonction {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 150)
    private String nom;

    public Fonction() {}

    public Fonction(String nom) {
        this.nom = nom;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getNom() { return nom; }
    public void setNom(String nom) { this.nom = nom; }
}
