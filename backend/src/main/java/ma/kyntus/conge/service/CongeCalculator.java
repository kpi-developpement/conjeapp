package ma.kyntus.conge.service;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;

/**
 * Reproduction exacte des formules du fichier Excel "ETAT DE CONGE -KYNTUS NETWORK MOROCCO BRANCH".
 *
 * <pre>
 * E  DATE ANCIEN     : saisie
 * F  DATE EMB        : saisie
 * G  (clôture)       : paramètre exercice
 * H  AUJOURDHUI      : paramètre exercice (date de référence)
 * I  DATE D EXERC    : paramètre exercice
 * J  NB MOIS 2025    = DATEDIF(F, TODAY(), "m")
 * K  NB MOIS         = ROUNDDOWN((H-F)/30, 0)
 * L  ANCIEN DEC      = (H-E)/360
 * M  NR ANN REEL     = (H-F)/365
 * N  NR MOIS         = DATEDIF(H, I+1, "y") &amp; "ans" &amp; DATEDIF(H, I+1, "ym") &amp; "mois"
 * O  NR MOIS         = DATEDIF(H, TODAY(), "m")
 * P  DROIT 2026      = O * 1.5
 * Q  ANCIEN          = IF(L&lt;5,0,IF(L&lt;11,1.5,IF(L&lt;16,3,IF(L&lt;21,4.5,IF(L&lt;26,6)))))
 * R  RELIQUAT 2025   = 1.5*J - 3.5
 * S..AD JAN..DÉC     : jours pris (saisie)
 * AE BANQUE DE CONGE = (R+Q) - SOMME(S:AD)
 * </pre>
 *
 * DATEDIF renvoie #NOMBRE! dans Excel si la date de début est postérieure à la date de fin :
 * on renvoie alors {@code null}, ce qui propage la valeur vide comme le ferait Excel.
 */
public final class CongeCalculator {

    private CongeCalculator() {}

    public record Input(LocalDate dateAnciennete, LocalDate dateEmbauche,
                        LocalDate dateReference, LocalDate dateExercice,
                        LocalDate today, double[] mois) {}

    public record Result(Integer nbMois2025, Integer nbMois, Double ancienDec, Double nrAnnReel,
                         String nrMoisLabel, Integer nrMois, Double droit, Double ancien,
                         Double reliquat, double totalPris, Double banque) {}

    public static Result compute(Input in) {
        LocalDate E = in.dateAnciennete();
        LocalDate F = in.dateEmbauche();
        LocalDate H = in.dateReference();
        LocalDate I = in.dateExercice();
        LocalDate today = in.today();

        Integer J = datedifM(F, today);
        // ROUNDDOWN(x, 0) tronque vers zéro (division entière Java)
        Integer K = (H != null && F != null) ? (int) (days(F, H) / 30) : null;
        Double L = (H != null && E != null) ? days(E, H) / 360.0 : null;
        Double M = (H != null && F != null) ? days(F, H) / 365.0 : null;
        String N = null;
        if (H != null && I != null) {
            Integer y = datedifY(H, I.plusDays(1));
            Integer ym = datedifYM(H, I.plusDays(1));
            if (y != null && ym != null) N = y + "ans" + ym + "mois";
        }
        Integer O = datedifM(H, today);
        Double P = O == null ? null : O * 1.5;
        Double Q = L == null ? null : ancienBonus(L);
        Double R = J == null ? null : 1.5 * J - 3.5;

        double total = 0;
        if (in.mois() != null) for (double d : in.mois()) total += d;

        Double AE = (R == null || Q == null) ? null : (R + Q) - total;

        return new Result(J, K, L, M, N, O, P, Q, R, total, AE);
    }

    /** IF(L<5,0,IF(L<11,1.5,IF(L<16,3,IF(L<21,4.5,IF(L<26,6))))) — au-delà de 26 Excel renvoie FAUX (=0). */
    public static double ancienBonus(double l) {
        if (l < 5) return 0;
        if (l < 11) return 1.5;
        if (l < 16) return 3;
        if (l < 21) return 4.5;
        if (l < 26) return 6;
        return 0;
    }

    static long days(LocalDate from, LocalDate to) {
        return ChronoUnit.DAYS.between(from, to);
    }

    static Integer datedifM(LocalDate start, LocalDate end) {
        if (start == null || end == null || start.isAfter(end)) return null;
        return (int) ChronoUnit.MONTHS.between(start, end);
    }

    static Integer datedifY(LocalDate start, LocalDate end) {
        if (start == null || end == null || start.isAfter(end)) return null;
        return (int) ChronoUnit.YEARS.between(start, end);
    }

    static Integer datedifYM(LocalDate start, LocalDate end) {
        Integer m = datedifM(start, end);
        return m == null ? null : m % 12;
    }
}
