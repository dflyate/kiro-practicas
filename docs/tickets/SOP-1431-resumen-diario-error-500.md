# SOP-1431 — El resumen diario responde error 500

**Reportado por:** Operaciones
**Fecha:** 11 de noviembre de 2026
**Severidad:** Media (bloquea el cierre diario)

## Descripción

El resumen operativo del 10 de noviembre no carga. El panel de Operaciones muestra "Error interno del servidor".

Con otras fechas funciona con normalidad.

## Cómo reproducirlo

Con la API en ejecución:

```bash
curl "http://localhost:3000/reports/daily-summary?date=2026-11-10"
```

Respuesta:

```json
{ "error": "InternalServerError", "message": "Error interno del servidor." }
```

Para comparar, esta fecha sí responde:

```bash
curl "http://localhost:3000/reports/daily-summary?date=2026-11-09"
```

## Observaciones de Operaciones

- Empezó a fallar el mismo día en que se migraron los envíos pendientes del sistema anterior.
- Las pruebas automáticas del resumen pasan sin problema.
