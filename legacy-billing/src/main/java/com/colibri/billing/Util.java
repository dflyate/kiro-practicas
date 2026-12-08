package com.colibri.billing;

import java.math.BigDecimal;
import java.math.RoundingMode;

public class Util {

    public static double r2(double v) {
        return BigDecimal.valueOf(v).setScale(2, RoundingMode.HALF_UP).doubleValue();
    }

    // los archivos de bodega vienen con coma
    public static double pd(String s) {
        if (s == null) return 0;
        s = s.trim();
        if (s.length() == 0) return 0;
        return Double.parseDouble(s.replace(",", "."));
    }

    public static String lp(String s, int n) {
        StringBuilder sb = new StringBuilder();
        for (int i = s.length(); i < n; i++) sb.append(' ');
        return sb.append(s).toString();
    }

    public static String rp(String s, int n) {
        StringBuilder sb = new StringBuilder(s);
        while (sb.length() < n) sb.append(' ');
        return sb.toString();
    }

    public static String f2(double v) {
        return String.format(java.util.Locale.US, "%.2f", v);
    }
}
