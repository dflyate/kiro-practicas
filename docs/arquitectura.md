# Arquitectura

## Contexto

Hasta 2025, Colibrí Express calculaba y facturaba los envíos con un proceso nocturno en Java (`legacy-billing`) que leía un archivo CSV generado por bodega. En 2026 el equipo de Plataforma empezó a reemplazarlo por una API (`orders-api`) que cotiza y registra los pedidos en línea.

La migración no ha terminado:

- Las reglas de tarifas se portaron de `TarifaCalc.java` a `orders-api/src/domain/pricing.ts`.
- El 10 de noviembre de 2026 se migraron a la API los envíos pendientes del sistema anterior.
- `legacy-billing` ya no recibe cambios, pero sigue siendo la referencia cuando hay dudas sobre una tarifa.

## Componentes

```
                 ┌──────────────────────┐
  clientes ────▶ │      orders-api      │ ──▶ export JSON ──▶ ops-scripts ──▶ Amazon S3
  (web, ventas)  │  TypeScript, Express │                     (Python, boto3)   (reportes)
                 └──────────────────────┘
                            ▲
                            │ reglas portadas
                 ┌──────────────────────┐
                 │    legacy-billing    │
                 │   Java, proceso batch│
                 └──────────────────────┘
```

## orders-api

Organización por capas. Las dependencias siempre apuntan hacia adentro: rutas → servicios → dominio.

| Capa | Carpeta | Responsabilidad |
|---|---|---|
| Rutas | `src/routes/` | HTTP: leer la petición, validar y responder. Sin lógica de negocio. |
| Servicios | `src/services/` | Casos de uso: crear pedidos, armar resúmenes. |
| Dominio | `src/domain/` | Reglas de negocio puras: tarifas, validaciones, códigos de seguimiento. Sin Express ni acceso a datos. |
| Repositorios | `src/repositories/` | Acceso a datos detrás de la interfaz `OrderRepository`. |
| Middleware | `src/middleware/` | Manejo de errores y rutas no encontradas. |

Decisiones vigentes:

- **Persistencia en memoria.** `InMemoryOrderRepository` carga `data/orders.seed.json` al iniciar. El plan es reemplazarlo por Amazon DynamoDB implementando la misma interfaz.
- **Validación manual.** Las entradas se validan en `src/domain/validators.ts` y devuelven una lista de errores por campo.
- **Dinero.** Los importes se redondean a 2 decimales una sola vez, al final del cálculo, con `roundMoney`.
- **Fechas.** Todo se guarda en UTC con formato ISO 8601.
- **Módulos ES.** Los imports relativos llevan extensión `.js` (resolución `NodeNext`).

## ops-scripts

Cada script interpreta argumentos y coordina; la lógica vive en el paquete `colibri_ops/`. Los scripts que tocan AWS usan `boto3` y nunca llevan credenciales en el código.

## legacy-billing

Tres clases sin pruebas ni documentación. `FactBatch` lee el CSV de bodega y llama a `TarifaCalc.calc` por cada envío. Nadie del equipo actual participó en su desarrollo.
