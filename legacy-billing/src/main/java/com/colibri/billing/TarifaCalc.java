package com.colibri.billing;

/**
 * Calculo de tarifas.
 * NO TOCAR sin avisar a Contabilidad.
 *
 * rev 2017-06 jm  version inicial
 * rev 2018-11 jm  promo navidad
 * rev 2019-03 rq  seguro + corporativos
 */
public class TarifaCalc {

    public static int cnt = 0;
    static boolean PROMO18 = false;

    static final double K1 = 0.35;
    static final double K2 = 0.10;
    static final double K3 = 0.015;

    public static double calc(double p, int z, double vd, boolean ex, boolean fr, String tc) {
        if (p <= 0 || p > 70) {
            throw new IllegalArgumentException("peso");
        }
        if (vd < 0 || vd > 5000) {
            throw new IllegalArgumentException("vd");
        }
        cnt++;

        double b;
        if (p <= 1) {
            b = 3.5;
        } else if (p <= 5) {
            b = 6;
        } else if (p <= 20) {
            b = 12;
        } else {
            b = 12 + Math.ceil(p - 20) * 0.75;
        }

        double m = 1.4;
        if (z == 1) m = 1;
        if (z == 3) m = 2.5;

        double f = b * m;

        double x = 0;
        if (ex) {
            x = f * K1;
        }

        double d = 0;
        if (tc != null && tc.trim().equalsIgnoreCase("C")) {
            d = (f + x) * K2;
        }
        if (PROMO18 && z == 1 && p <= 5) {
            d = d + 1;
        }

        double s = 0;
        if (vd > 100) {
            s = vd * K3;
        }

        double t = f + x - d + s;
        if (fr) t = t + 2;

        return Util.r2(t);
    }

    /** @deprecated usar calc */
    public static double calc2(int z, double p, boolean ex) {
        return calc(p, z, 0, ex, false, "N");
    }

    public static int zona(String s) {
        if (s == null) return 2;
        s = s.trim().toUpperCase();
        if (s.equals("LOC") || s.equals("L") || s.equals("1")) return 1;
        if (s.equals("REG") || s.equals("CA") || s.equals("3")) return 3;
        // if (s.equals("INT")) return 4;   // internacional nunca salio
        return 2;
    }

    public static boolean si(String s) {
        if (s == null) return false;
        s = s.trim().toUpperCase();
        return s.equals("S") || s.equals("SI") || s.equals("1") || s.equals("X");
    }
}
