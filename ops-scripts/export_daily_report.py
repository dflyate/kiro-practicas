#!/usr/bin/env python3
"""Genera el reporte operativo de pedidos por zona y, opcionalmente, lo sube a S3.

Ejemplos:
    python export_daily_report.py --date 2026-11-10
    python export_daily_report.py --from 2026-11-08 --to 2026-11-11
    python export_daily_report.py --date 2026-11-10 --upload --bucket colibri-express-reports-dev
"""

from __future__ import annotations

import argparse
import csv
import json
import sys
from pathlib import Path

from colibri_ops.report_utils import (
    aggregate_by_zone,
    build_report_key,
    filter_by_date_range,
    filter_by_day,
    parse_iso_date,
    to_csv_rows,
)
from colibri_ops.s3_client import upload_report

DEFAULT_INPUT = Path(__file__).parent / "sample_data" / "orders_export.json"


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description="Reporte operativo de pedidos por zona.")
    parser.add_argument(
        "--input", type=Path, default=DEFAULT_INPUT, help="Export de pedidos en JSON."
    )
    parser.add_argument("--date", help="Día del reporte (AAAA-MM-DD).")
    parser.add_argument("--from", dest="start", help="Primer día del rango (inclusive).")
    parser.add_argument("--to", dest="end", help="Último día del rango (inclusive).")
    parser.add_argument("--out", type=Path, default=Path("out"), help="Carpeta de salida.")
    parser.add_argument("--upload", action="store_true", help="Sube el CSV a S3.")
    parser.add_argument("--bucket", help="Bucket de destino (requerido con --upload).")
    parser.add_argument("--prefix", default="reports", help="Prefijo de la clave en S3.")
    return parser


def main(argv: list[str] | None = None) -> int:
    parser = build_parser()
    args = parser.parse_args(argv)

    if args.date and (args.start or args.end):
        parser.error("Usa --date o el par --from/--to, pero no ambos.")
    if not args.date and not (args.start and args.end):
        parser.error("Indica --date o el par --from/--to.")
    if args.upload and not args.bucket:
        parser.error("--upload requiere --bucket.")

    orders = json.loads(args.input.read_text(encoding="utf-8"))

    if args.date:
        start = end = parse_iso_date(args.date)
        selected = filter_by_day(orders, start)
    else:
        start, end = parse_iso_date(args.start), parse_iso_date(args.end)
        selected = filter_by_date_range(orders, start, end)

    rows = to_csv_rows(aggregate_by_zone(selected))
    key = build_report_key(args.prefix, start, end)

    args.out.mkdir(parents=True, exist_ok=True)
    local_path = args.out / Path(key).name
    with local_path.open("w", newline="", encoding="utf-8") as handle:
        csv.writer(handle).writerows(rows)

    print(f"Pedidos incluidos: {len(selected)}")
    print(f"Reporte generado: {local_path}")

    if args.upload:
        uri = upload_report(local_path, args.bucket, key)
        print(f"Reporte subido: {uri}")

    return 0


if __name__ == "__main__":
    sys.exit(main())
