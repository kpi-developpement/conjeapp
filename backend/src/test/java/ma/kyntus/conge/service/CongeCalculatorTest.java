package ma.kyntus.conge.service;

import org.junit.jupiter.api.Test;

import java.time.LocalDate;

import static org.junit.jupiter.api.Assertions.*;

/** Vérifie que les formules donnent les mêmes valeurs que le fichier Excel d'origine. */
class CongeCalculatorTest {

    @Test
    void reproduitLaLigneExcel() {
        // Valeurs mises en cache dans Classeur_1 : TODAY() = 26/11/2026
        var r = CongeCalculator.compute(new CongeCalculator.Input(
                LocalDate.of(2024, 12, 9), LocalDate.of(2025, 5, 1),
                LocalDate.of(2026, 1, 1), LocalDate.of(2026, 12, 31),
                LocalDate.of(2026, 11, 26),
                new double[]{0, 0, 0, 2, 0, 0, 1, 0, 0, 0, 0, 0}));

        assertEquals(18, r.nbMois2025());          // J
        assertEquals(8, r.nbMois());               // K
        assertEquals(1.0777777, r.ancienDec(), 1e-6); // L
        assertEquals(0.6712328, r.nrAnnReel(), 1e-6); // M
        assertEquals("1ans0mois", r.nrMoisLabel()); // N
        assertEquals(10, r.nrMois());              // O
        assertEquals(15.0, r.droit());             // P
        assertEquals(0.0, r.ancien());             // Q
        assertEquals(23.5, r.reliquat());          // R
        assertEquals(3.0, r.totalPris());
        assertEquals(20.5, r.banque());            // AE
    }

    @Test
    void tranchesAnciennete() {
        assertEquals(0, CongeCalculator.ancienBonus(4.9));
        assertEquals(1.5, CongeCalculator.ancienBonus(5));
        assertEquals(3, CongeCalculator.ancienBonus(11));
        assertEquals(4.5, CongeCalculator.ancienBonus(16));
        assertEquals(6, CongeCalculator.ancienBonus(25.9));
    }
}
