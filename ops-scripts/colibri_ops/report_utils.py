"""Funciones de apoyo para los reportes operativos."""

from __future__ import annotations

from collections.abc import Iterable
from dataclasses import dataclass, field
from datetime import date, datetime
from decimal import ROUND_HALF_UP, Decimal, InvalidOperation
from typing import Any

ZONES = ("LOCAL", "NACIONAL", "REGIONAL")
CENTS = Decimal("0.01")


@dataclass
class ZoneTotals:
    orders: int = 0
    weight_kg: Decimal = field(default_factory=lambda: Decimal("0"))
    revenue: Decimal = field(default_factory=lambda: Decimal("0"))
    declared_value: Decimal = field(default_factory=lambda: Decimal("0"))


def parse_iso_date(value: str) -> date:
    """Convierte 'AAAA-MM-DD' en un objeto date."""
    try:
        return datetime.strptime(value, "%Y-%m-%d").date()
    except ValueError as exc:
        raise ValueError(f"Fecha inválida: {value!r}. Usa el formato AAAA-MM-DD.") from exc


def order_date(order: dict[str, Any]) -> date:
    """Fecha (UTC) en la que se creó el pedido."""
    created_at = str(order["createdAt"]).replace("Z", "+00:00")
    return datetime.fromisoformat(created_at).date()


def filter_by_day(orders: Iterable[dict[str, Any]], day: date) -> list[dict[str, Any]]:
    """Pedidos creados en un día concreto."""
    return [order for order in orders if order_date(order) == day]


def filter_by_date_range(
    orders: Iterable[dict[str, Any]], start: date, end: date
) -> list[dict[str, Any]]:
    """Pedidos creados entre start y end, ambos días inclusive."""
    if start > end:
        raise ValueError("La fecha inicial no puede ser posterior a la final.")
    return [order for order in orders if start <= order_date(order) <= end]


def parse_money(value: Any) -> Decimal:
    """Convierte importes como 12.5, '12.50', '$1,234.50' o None en Decimal.

    None y la cadena vacía se interpretan como 0. No admite coma decimal ('12,50').
    """
    if value is None:
        return Decimal("0")
    if isinstance(value, bool):
        raise ValueError(f"Importe inválido: {value!r}")
    if isinstance(value, (int, float, Decimal)):
        return Decimal(str(value))
    text = str(value).strip().replace("$", "").replace(",", "")
    if text == "":
        return Decimal("0")
    try:
        return Decimal(text)
    except InvalidOperation as exc:
        raise ValueError(f"Importe inválido: {value!r}") from exc


def aggregate_by_zone(orders: Iterable[dict[str, Any]]) -> dict[str, ZoneTotals]:
    """Acumula pedidos, peso, ingresos y valor declarado por zona."""
    totals = {zone: ZoneTotals() for zone in ZONES}
    for order in orders:
        zone = order["zone"]
        if zone not in totals:
            totals[zone] = ZoneTotals()
        zone_totals = totals[zone]
        zone_totals.orders += 1
        zone_totals.weight_kg += Decimal(str(order["weightKg"]))
        zone_totals.revenue += parse_money(order.get("shippingCost"))
        zone_totals.declared_value += parse_money(order.get("declaredValue"))
    return totals


def format_amount(amount: Decimal) -> str:
    return str(amount.quantize(CENTS, rounding=ROUND_HALF_UP))


def to_csv_rows(totals: dict[str, ZoneTotals]) -> list[list[str]]:
    """Filas del CSV del reporte: encabezado, una fila por zona y el total."""
    rows = [["zona", "pedidos", "peso_kg", "ingresos_usd", "valor_declarado_usd"]]
    grand = ZoneTotals()
    for zone, zone_totals in totals.items():
        rows.append(
            [
                zone,
                str(zone_totals.orders),
                format_amount(zone_totals.weight_kg),
                format_amount(zone_totals.revenue),
                format_amount(zone_totals.declared_value),
            ]
        )
        grand.orders += zone_totals.orders
        grand.weight_kg += zone_totals.weight_kg
        grand.revenue += zone_totals.revenue
        grand.declared_value += zone_totals.declared_value
    rows.append(
        [
            "TOTAL",
            str(grand.orders),
            format_amount(grand.weight_kg),
            format_amount(grand.revenue),
            format_amount(grand.declared_value),
        ]
    )
    return rows


def build_report_key(prefix: str, start: date, end: date | None = None) -> str:
    """Clave S3 del reporte.

    Un día:  <prefix>/daily/2026/11/2026-11-10.csv
    Rango:   <prefix>/range/2026-11-08_2026-11-11.csv
    """
    clean_prefix = prefix.strip("/")
    if end is None or end == start:
        return f"{clean_prefix}/daily/{start:%Y}/{start:%m}/{start.isoformat()}.csv"
    return f"{clean_prefix}/range/{start.isoformat()}_{end.isoformat()}.csv"
