# Reglas de tarifa — legacy-billing

Documento de referencia derivado de la revisión del módulo `legacy-billing` y de
`docs/tarifario-2026.md`. Describe cómo calcula la tarifa el código tal como existe hoy,
señala dónde se aparta del tarifario y sirve de punto de partida para quien deba
modificarlo.

Toda la lógica vive en un único método estático:

```
TarifaCalc.calc(double p, int z, double vd, boolean ex, boolean fr, String tc)
```

Los parámetros son: peso en kg (`p`), zona como entero (`z`), valor declarado (`vd`),
bandera express (`ex`), bandera frágil (`fr`) y tipo de cliente (`tc`).

---

## Paso 0 — Conversión de texto de zona a entero

Antes de llamar a `calc()`, `FactBatch` convierte el texto del CSV con `TarifaCalc.zona()`.

```java
// TarifaCalc.zona()
if (s == null) return 2;
s = s.trim().toUpperCase();
if (s.equals("LOC") || s.equals("L") || s.equals("1")) return 1;
if (s.equals("REG") || s.equals("CA") || s.equals("3")) return 3;
return 2;
```

| Texto aceptado | Zona interna | Nombre tarifario |
|---|---|---|
| `LOC`, `L`, `1` | 1 | Local |
| `NAC`, cualquier otro texto | 2 | Nacional |
| `REG`, `CA`, `3` | 3 | Regional |

> ⚠️ **`CA` no aparece en el tarifario.** El tarifario solo nombra "Regional". `CA` es un
> alias que el código acepta silenciosamente.
>
> ⚠️ **Texto desconocido cae en Nacional sin aviso.** Si el CSV trae una zona no
> reconocida (p. ej. `SUR`, como ocurre con G-190212), el envío se factura como Nacional
> sin ningún error ni advertencia. El tarifario no define zona `SUR`.

---

## Paso 1 — Validaciones de entrada

```java
// TarifaCalc.calc()
if (p <= 0 || p > 70) {
    throw new IllegalArgumentException("peso");
}
if (vd < 0 || vd > 5000) {
    throw new IllegalArgumentException("vd");
}
```

Si alguna validación falla, el método lanza una excepción y `FactBatch` registra la guía
en la lista de rechazados sin detener el proceso.

- Peso máximo 70 kg: coincide con el tarifario.
- Valor declarado máximo $5 000: coincide con el tarifario.
- Peso mínimo (`p > 0`): el tarifario no lo menciona, pero es implícito.

---

## Paso 2 — Tarifa base por peso (`b`)

```java
// TarifaCalc.calc()
if (p <= 1) {
    b = 3.5;
} else if (p <= 5) {
    b = 6;
} else if (p <= 20) {
    b = 12;
} else {
    b = 12 + Math.ceil(p - 20) * 0.75;
}
```

| Condición en el código | Tarifa base | Tarifario |
|---|---|---|
| `p <= 1` | $3.50 | Hasta 1 kg → $3.50 ✅ |
| `p <= 5` | $6.00 | Más de 1 kg hasta 5 kg → $6.00 ✅ |
| `p <= 20` | $12.00 | Más de 5 kg hasta 20 kg → $12.00 ✅ |
| `p > 20` | $12.00 + $0.75 × ceil(p − 20) | Más de 20 kg → $12.00 + $0.75 por kg o fracción ✅ |

`Math.ceil` redondea hacia arriba la fracción de kilogramo extra, que es lo que el
tarifario expresa con "por cada kg adicional o fracción".

---

## Paso 3 — Multiplicador de zona (`m`) y flete base (`f`)

```java
// TarifaCalc.calc()
double m = 1.4;
if (z == 1) m = 1;
if (z == 3) m = 2.5;

double f = b * m;
```

| Zona | Factor en el código | Factor en el tarifario |
|---|---|---|
| 1 — Local | 1.0 | 1.0 ✅ |
| 2 — Nacional | 1.4 | 1.4 ✅ |
| 3 — Regional | 2.5 | 2.5 ✅ |

El flete `f` es la tarifa base multiplicada por el factor de zona, igual que lo define el
tarifario: "El flete es la tarifa base multiplicada por el factor de la zona."

---

## Paso 4 — Recargo express (`x`)

```java
// TarifaCalc.calc()
double x = 0;
if (ex) {
    x = f * K1;   // K1 = 0.35
}
```

35 % sobre el flete. Coincide con el tarifario: "Entrega express: 35% adicional sobre
el flete." ✅

---

## Paso 5 — Descuento corporativo (`d`)

```java
// TarifaCalc.calc()
double d = 0;
if (tc != null && tc.trim().equalsIgnoreCase("C")) {
    d = (f + x) * K2;   // K2 = 0.10
}
```

> ⚠️ **DISCREPANCIA CON EL TARIFARIO.**
>
> El tarifario dice: "Los clientes con contrato corporativo reciben un 10% de descuento
> **en el flete**." La base del descuento debería ser `f` (el flete).
>
> El código aplica el 10% sobre `(f + x)`, es decir, flete más recargo express. En
> cualquier envío express corporativo el código concede un descuento mayor al
> documentado. La diferencia por unidad es `x * 0.10`.

---

## Paso 6 — Código muerto: Promoción Navidad 2018

```java
// TarifaCalc.calc()
static boolean PROMO18 = false;

// ...
if (PROMO18 && z == 1 && p <= 5) {
    d = d + 1;
}
```

`PROMO18` está fijado en `false` en el código fuente. Este bloque nunca ejecuta, pero
sigue presente desde la revisión de noviembre 2018 (`rev 2018-11 jm promo navidad`).

> ⚠️ **No aparece en el tarifario 2026.** La condición se puede reactivar con un cambio
> de una sola línea (`false` → `true`) sin que ninguna otra parte del código lo impida.
> Mientras no se elimine representa un riesgo de activación accidental.

---

## Paso 7 — Seguro (`s`)

```java
// TarifaCalc.calc()
double s = 0;
if (vd > 100) {
    s = vd * K3;   // K3 = 0.015
}
```

1.5 % del valor declarado cuando este supera $100. Coincide con el tarifario: "Seguro:
1.5% del valor declarado, cuando el valor declarado supera $100." ✅

---

## Paso 8 — Recargo frágil y total

```java
// TarifaCalc.calc()
double t = f + x - d + s;
if (fr) t = t + 2;

return Util.r2(t);
```

$2.00 fijo por paquete frágil. Coincide con el tarifario: "Manejo de paquete frágil:
$2.00 por paquete." ✅

El recargo frágil se suma después del descuento corporativo, por lo que el descuento
no lo afecta. El tarifario no documenta el orden de aplicación ("la referencia es el
sistema de facturación"), así que no hay contradicción formal.

`Util.r2()` redondea el resultado final a dos decimales con `HALF_UP` via `BigDecimal`.
El tarifario no especifica regla de redondeo.

---

## Fórmula completa

```
f = b × m
x = f × 0.35          (solo si express)
d = (f + x) × 0.10    (solo si corporativo — ver discrepancia Paso 5)
s = vd × 0.015        (solo si vd > 100)
frágil = 2.00         (solo si frágil)

total = f + x − d + s + frágil
total = redondeo HALF_UP a 2 decimales
```

---

## Resumen de discrepancias y riesgos

| Elemento | Situación |
|---|---|
| Descuento corporativo (Paso 5) | ⚠️ **Contradice el tarifario**: el código descuenta sobre `f + x`; el tarifario dice solo `f` |
| Promoción Navidad 2018 (Paso 6) | ⚠️ **No está en el tarifario**: código muerto pero reactivable en una línea |
| Alias `CA` para zona Regional (Paso 0) | ⚠️ **No aparece en el tarifario**: funciona, pero no está documentado |
| Zona desconocida → Nacional silencioso (Paso 0) | ⚠️ **No aparece en el tarifario**: puede cobrar tarifa incorrecta sin advertir |

---

## Verificación: G-190210

Fila del CSV:

```
G-190210;9,8;REG;450;S;;C
```

| Campo | Valor raw | Interpretado |
|---|---|---|
| Peso | `9,8` | 9.8 kg (coma → punto vía `Util.pd`) |
| Zona | `REG` | z = 3, Regional (`TarifaCalc.zona`) |
| Valor declarado | `450` | $450.00 |
| Express | `S` | `true` (`TarifaCalc.si`) |
| Frágil | vacío | `false` |
| Tipo cliente | `C` | corporativo |

### Según el código

| Paso | Cálculo | Resultado |
|---|---|---|
| Tarifa base `b` | `p = 9.8`, tramo `p <= 20` | $12.00 |
| Flete `f` | `12.00 × 2.5` | $30.00 |
| Express `x` | `30.00 × 0.35` | $10.50 |
| Descuento `d` | `(30.00 + 10.50) × 0.10` | $4.05 |
| Seguro `s` | `450 × 0.015` (vd > 100) | $6.75 |
| Frágil | no aplica | $0.00 |
| **Total** | `30.00 + 10.50 − 4.05 + 6.75` | **$43.20** |

### Según el tarifario

| Paso | Cálculo | Resultado |
|---|---|---|
| Tarifa base `b` | peso 9.8 kg, tramo 5–20 kg | $12.00 |
| Flete `f` | `12.00 × 2.5` | $30.00 |
| Express `x` | `30.00 × 0.35` | $10.50 |
| Descuento `d` | `30.00 × 0.10` (solo sobre flete) | $3.00 |
| Seguro `s` | `450 × 0.015` | $6.75 |
| Frágil | no aplica | $0.00 |
| **Total** | `30.00 + 10.50 − 3.00 + 6.75` | **$44.25** |

### Diferencia

El código cobra **$43.20** y el tarifario indica **$44.25**. La diferencia de **$1.05**
proviene íntegramente de la discrepancia del Paso 5: el código incluye el recargo
express ($10.50) en la base del descuento corporativo, lo que amplía el descuento de
$3.00 a $4.05.
