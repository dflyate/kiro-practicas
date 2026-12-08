package com.colibri.billing;

import java.io.BufferedReader;
import java.io.FileReader;
import java.util.ArrayList;
import java.util.List;

/**
 * Proceso nocturno de facturacion.
 * Uso: java com.colibri.billing.FactBatch archivo.csv
 *
 * Formato: guia;peso;zona;valor;express;fragil;tipo
 */
public class FactBatch {

    static double[] tz = new double[4];
    static int[] nz = new int[4];
    static List<String> rech = new ArrayList<String>();

    public static void main(String[] args) throws Exception {
        String arch = args.length > 0 ? args[0] : "data/envios_2019.csv";
        BufferedReader br = new BufferedReader(new FileReader(arch));
        String l;
        int n = 0;
        while ((l = br.readLine()) != null) {
            n++;
            if (l.trim().length() == 0 || l.startsWith("#")) continue;
            if (n == 1 && l.toLowerCase().startsWith("guia")) continue;
            String[] c = l.split(";", -1);
            try {
                double p = Util.pd(c[1]);
                int z = TarifaCalc.zona(c[2]);
                double vd = Util.pd(c[3]);
                boolean ex = TarifaCalc.si(c[4]);
                boolean fr = TarifaCalc.si(c[5]);
                String tc = c.length > 6 ? c[6] : "N";
                double t = TarifaCalc.calc(p, z, vd, ex, fr, tc);
                tz[z] += t;
                nz[z]++;
                System.out.println(Util.rp(c[0], 12) + Util.lp(Util.f2(p), 8) + "  Z" + z + Util.lp(Util.f2(t), 10));
            } catch (Exception e) {
                rech.add(c[0] + " (" + e.getMessage() + ")");
            }
        }
        br.close();

        System.out.println("----------------------------------");
        double g = 0;
        for (int i = 1; i <= 3; i++) {
            System.out.println("ZONA " + i + Util.lp(String.valueOf(nz[i]), 6) + Util.lp(Util.f2(Util.r2(tz[i])), 12));
            g += tz[i];
        }
        System.out.println("TOTAL " + Util.lp(Util.f2(Util.r2(g)), 18));
        System.out.println("CALCULOS: " + TarifaCalc.cnt);
        if (rech.size() > 0) {
            System.out.println("RECHAZADOS: " + rech.size());
            for (String r : rech) System.out.println("  " + r);
        }
    }
}
