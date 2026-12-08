# ops-scripts

Scripts que usa el equipo de Operaciones de Colibrí Express para tareas recurrentes. Están escritos en Python y usan `boto3` cuando necesitan hablar con AWS.

## Preparar el entorno

```bash
cd ops-scripts
python -m venv .venv
source .venv/bin/activate        # En Windows: .venv\Scripts\activate
pip install -r requirements.txt
```

## Scripts disponibles

| Script | Qué hace |
|---|---|
| `export_daily_report.py` | Genera el reporte de pedidos por zona en CSV y, con `--upload`, lo sube a S3. |

```bash
# Reporte de un día (no necesita credenciales de AWS)
python export_daily_report.py --date 2026-11-10

# Reporte de un rango de fechas
python export_daily_report.py --from 2026-11-08 --to 2026-11-11

# Subir el reporte a S3 (requiere credenciales configuradas)
python export_daily_report.py --date 2026-11-10 --upload --bucket colibri-express-reports-dev
```

Los reportes se guardan en `out/`. El archivo `sample_data/orders_export.json` es un export de la API de pedidos para trabajar sin conexión.

## Pruebas y estilo

```bash
pytest
ruff check .
```

## Convenciones

- Todo script que modifique o elimine recursos en AWS debe tener modo `--dry-run`.
- Nada de credenciales en el código: usa perfiles de AWS o variables de entorno.
- La lógica va en `colibri_ops/` (con pruebas); el script solo interpreta argumentos y coordina.
