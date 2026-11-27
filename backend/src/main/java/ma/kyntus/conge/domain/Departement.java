package ma.kyntus.conge.domain;

import jakarta.persistence.*;

/** Colonne "Service" du fichier Excel (ex : Pôle client / Gestion du retard/satcli). */
@Entity
@Table(name = "departements")
public class Departement {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 200)
    private String nom;

    @Column(length = 20)
    private String couleur;

    public Departement() {}

    public Departement(String nom, String couleur) {
        this.nom = nom;
        this.couleur = couleur;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getNom() { return nom; }
    public void setNom(String nom) { this.nom = nom; }
    public String getCouleur() { return couleur; }
    public void setCouleur(String couleur) { this.couleur = couleur; }
}
