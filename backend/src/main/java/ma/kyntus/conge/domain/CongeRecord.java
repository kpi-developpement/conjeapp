package ma.kyntus.conge.domain;

import jakarta.persistence.*;

/** Une ligne de l'état de congé : un collaborateur + les jours pris par mois (JAN..DÉC). */
@Entity
@Table(name = "conge_records",
        uniqueConstraints = @UniqueConstraint(columnNames = {"employee_id", "exercice_id"}))
public class CongeRecord {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "employee_id")
    private Employee employee;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "exercice_id")
    private Exercice exercice;

    private double jan, fev, mar, avr, mai, jui, juil, aou, sep, oct, nov, dec;

    @Column(length = 500)
    private String note;

    public double[] getMois() {
        return new double[]{jan, fev, mar, avr, mai, jui, juil, aou, sep, oct, nov, dec};
    }

    public void setMois(double[] m) {
        if (m == null || m.length != 12) throw new IllegalArgumentException("12 mois attendus");
        jan = m[0]; fev = m[1]; mar = m[2]; avr = m[3]; mai = m[4]; jui = m[5];
        juil = m[6]; aou = m[7]; sep = m[8]; oct = m[9]; nov = m[10]; dec = m[11];
    }

    public void setMoisAt(int index, double value) {
        double[] m = getMois();
        m[index] = value;
        setMois(m);
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Employee getEmployee() { return employee; }
    public void setEmployee(Employee employee) { this.employee = employee; }
    public Exercice getExercice() { return exercice; }
    public void setExercice(Exercice exercice) { this.exercice = exercice; }
    public String getNote() { return note; }
    public void setNote(String note) { this.note = note; }
}
