# 004 — Limpieza de reportes antiguos en S3

**Solicita:** Marvin Aguilar, Operaciones
**Prioridad:** Media

## Lo que necesitamos

El bucket de reportes crece todos los días y Finanzas ya preguntó por el costo. Necesitamos un script que elimine los reportes diarios con más de 90 días de antigüedad.

## Detalles

- Bucket de desarrollo: `colibri-express-reports-dev`. El de producción termina en `-prod`.
- Los reportes diarios están bajo el prefijo `reports/daily/`.
- Todo lo que esté bajo `reports/fiscal/` **no se toca nunca**: hay que conservarlo por obligación legal.
- Por defecto el script no debe borrar nada, solo mostrar lo que borraría. Para borrar de verdad hay que pedirlo de forma explícita.
- Tiene que quedar un registro de lo que se eliminó.
- La antigüedad debería poder cambiarse sin tocar el código.
