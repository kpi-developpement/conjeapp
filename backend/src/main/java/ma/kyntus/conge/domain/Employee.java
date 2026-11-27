package ma.kyntus.conge.domain;

import jakarta.persistence.*;

import java.time.LocalDate;

/** Un collaborateur de la société (MAT, NOM-PRENOM, Service, FONCTION, DATE ANCIEN, DATE EMB). */
@Entity
@Table(name = "employees")
public class Employee {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** MAT */
    @Column(nullable = false, unique = true, length = 30)
    private String matricule;

    /** NOM -PRENOM */
    @Column(nullable = false, length = 200)
    private String nomPrenom;

    /** Service */
    @ManyToOne(fetch = FetchType.EAGER)
    private Departement departement;

    /** FONCTION */
    @ManyToOne(fetch = FetchType.EAGER)
    private Fonction fonction;

    /** DATE ANCIEN */
    private LocalDate dateAnciennete;

    /** DATE EMB */
    private LocalDate dateEmbauche;

    private String email;
    private String telephone;

    @Column(nullable = false)
    private boolean actif = true;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getMatricule() { return matricule; }
    public void setMatricule(String matricule) { this.matricule = matricule; }
    public String getNomPrenom() { return nomPrenom; }
    public void setNomPrenom(String nomPrenom) { this.nomPrenom = nomPrenom; }
    public Departement getDepartement() { return departement; }
    public void setDepartement(Departement departement) { this.departement = departement; }
    public Fonction getFonction() { return fonction; }
    public void setFonction(Fonction fonction) { this.fonction = fonction; }
    public LocalDate getDateAnciennete() { return dateAnciennete; }
    public void setDateAnciennete(LocalDate dateAnciennete) { this.dateAnciennete = dateAnciennete; }
    public LocalDate getDateEmbauche() { return dateEmbauche; }
    public void setDateEmbauche(LocalDate dateEmbauche) { this.dateEmbauche = dateEmbauche; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getTelephone() { return telephone; }
    public void setTelephone(String telephone) { this.telephone = telephone; }
    public boolean isActif() { return actif; }
    public void setActif(boolean actif) { this.actif = actif; }
}
