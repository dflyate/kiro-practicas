# Colibrí Express — plataforma de pedidos

Repositorio del equipo de Plataforma de **Colibrí Express**, una empresa de paquetería con sede en San Salvador que entrega en El Salvador y Centroamérica.

> Colibrí Express, sus clientes y sus datos son ficticios. El proyecto existe con fines educativos.

## Qué hay en este repositorio

| Carpeta | Lenguaje | Qué es | Estado |
|---|---|---|---|
| `orders-api/` | TypeScript (Node.js, Express) | API de pedidos y cotización de envíos. Reemplaza poco a poco al sistema anterior. | En desarrollo activo |
| `ops-scripts/` | Python (boto3) | Scripts del equipo de Operaciones: reportes y tareas recurrentes en AWS. | En uso |
| `legacy-billing/` | Java | Proceso nocturno de facturación de 2017. Contiene las reglas originales de tarifas. | Heredado, sin mantenimiento |
| `docs/` | Markdown | Arquitectura, tarifario, backlog de negocio y tickets de soporte. | — |

## Requisitos

- Node.js 20 o superior
- Python 3.11 o superior
- JDK 17 o superior (opcional: solo si quieres ejecutar `legacy-billing`)

## Inicio rápido

### API de pedidos

```bash
cd orders-api
npm ci
npm run dev          # http://localhost:3000
```

En otra terminal:

```bash
curl http://localhost:3000/health
curl http://localhost:3000/orders
curl -X POST http://localhost:3000/quotes \
  -H "Content-Type: application/json" \
  -d '{"weightKg": 3, "zone": "NACIONAL"}'
```

Comandos de calidad:

```bash
npm test             # pruebas (Vitest)
npm run lint         # ESLint
npm run typecheck    # TypeScript sin emitir archivos
npm run check        # lint + typecheck + test en secuencia (igual que el CI)
```

### Scripts de operaciones

```bash
cd ops-scripts
python -m venv .venv
source .venv/bin/activate        # En Windows: .venv\Scripts\activate
pip install -r requirements.txt
python export_daily_report.py --date 2026-11-10
pytest
```

### Facturación heredada (opcional)

```bash
cd legacy-billing
javac -d out src/main/java/com/colibri/billing/*.java
java -cp out com.colibri.billing.FactBatch data/envios_2019.csv
```

## Endpoints de la API

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/health` | Estado del servicio |
| POST | `/quotes` | Cotiza un envío y devuelve el desglose |
| POST | `/orders` | Crea un pedido |
| GET | `/orders` | Lista pedidos (filtros: `status`, `zone`) |
| GET | `/orders/:id` | Consulta un pedido |
| GET | `/reports/daily-summary?date=AAAA-MM-DD` | Resumen operativo del día |

## Problemas conocidos

- [SOP-1423](docs/tickets/SOP-1423-cobro-incorrecto-paquete-5kg.md): un cliente reporta un cobro mayor al del tarifario.
- [SOP-1431](docs/tickets/SOP-1431-resumen-diario-error-500.md): el resumen diario falla para una fecha concreta.

## Qué sigue

Las peticiones de negocio pendientes están en [`docs/backlog/`](docs/backlog/). Todavía no tienen especificación técnica.

## Más documentación

- [Arquitectura](docs/arquitectura.md)
- [Tarifario 2026](docs/tarifario-2026.md)
