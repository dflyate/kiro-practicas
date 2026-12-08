import csv
from decimal import Decimal

from colibri_ops.report_utils import aggregate_by_zone
from export_daily_report import main

ORDERS = [
    {"zone": "LOCAL", "weightKg": 2, "shippingCost": 6, "declaredValue": 50},
    {"zone": "LOCAL", "weightKg": 0.5, "shippingCost": 3.5, "declaredValue": 0},
    {"zone": "REGIONAL", "weightKg": 10, "shippingCost": 30, "declaredValue": 400},
]


def test_aggregate_by_zone_suma_por_zona():
    totals = aggregate_by_zone(ORDERS)

    assert totals["LOCAL"].orders == 2
    assert totals["LOCAL"].revenue == Decimal("9.5")
    assert totals["REGIONAL"].declared_value == Decimal("400")
    assert totals["NACIONAL"].orders == 0


def test_reporte_de_un_dia_genera_el_csv(tmp_path):
    exit_code = main(["--date", "2026-11-09", "--out", str(tmp_path)])

    assert exit_code == 0
    report = tmp_path / "2026-11-09.csv"
    rows = list(csv.reader(report.open(encoding="utf-8")))
    assert rows[0] == ["zona", "pedidos", "peso_kg", "ingresos_usd", "valor_declarado_usd"]
    assert rows[-1][0] == "TOTAL"
    assert rows[-1][1] == "4"
