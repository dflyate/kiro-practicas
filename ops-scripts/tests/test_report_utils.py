"""Tests de filter_by_date_range basados en su contrato.

Contrato de referencia
----------------------
Docstring (report_utils.py):
    "Pedidos creados entre start y end, ambos días inclusive."

Ayuda de export_daily_report.py:
    --from   "Primer día del rango (inclusive)."
    --to     "Último día del rango (inclusive)."

Los tests no consultan la implementación; solo verifican que la función
cumpla esa promesa pública.
"""

from __future__ import annotations

import pytest
from datetime import date

from colibri_ops.report_utils import filter_by_date_range


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def make_order(iso_date: str) -> dict:
    """Crea un pedido mínimo con createdAt en la fecha indicada (UTC)."""
    return {"createdAt": f"{iso_date}T00:00:00Z", "zone": "LOCAL",
            "weightKg": 1, "shippingCost": 5, "declaredValue": 100}


# Conjunto fijo de pedidos: uno por cada día de una semana
ORDERS = [make_order(f"2026-11-{d:02d}") for d in range(8, 15)]
# Fechas: 08, 09, 10, 11, 12, 13, 14


# ---------------------------------------------------------------------------
# Rango normal: varios días
# ---------------------------------------------------------------------------

class TestNormalRange:
    def test_primer_dia_incluido(self):
        """El día start debe aparecer en los resultados (inclusive)."""
        start = date(2026, 11, 8)
        end   = date(2026, 11, 11)
        result = filter_by_date_range(ORDERS, start, end)
        dates = {o["createdAt"][:10] for o in result}
        assert "2026-11-08" in dates, (
            "Contrato violado: el primer día (start) debe ser inclusive."
        )

    def test_ultimo_dia_incluido(self):
        """El día end debe aparecer en los resultados (inclusive)."""
        start = date(2026, 11, 8)
        end   = date(2026, 11, 11)
        result = filter_by_date_range(ORDERS, start, end)
        dates = {o["createdAt"][:10] for o in result}
        assert "2026-11-11" in dates, (
            "Contrato violado: el último día (end, --to) debe ser inclusive."
        )

    def test_dias_fuera_del_rango_excluidos(self):
        """Días antes de start y después de end no deben aparecer."""
        start = date(2026, 11, 9)
        end   = date(2026, 11, 12)
        result = filter_by_date_range(ORDERS, start, end)
        dates = {o["createdAt"][:10] for o in result}
        assert "2026-11-08" not in dates, "Día anterior a start no debería incluirse."
        assert "2026-11-13" not in dates, "Día posterior a end no debería incluirse."

    def test_cantidad_exacta_de_pedidos(self):
        """Para un rango de 4 días con un pedido por día deben devolver 4."""
        start = date(2026, 11, 9)
        end   = date(2026, 11, 12)
        result = filter_by_date_range(ORDERS, start, end)
        assert len(result) == 4, (
            f"Se esperaban 4 pedidos (09-12 inclusive), se obtuvieron {len(result)}."
        )


# ---------------------------------------------------------------------------
# Rango de un solo día (start == end)
# ---------------------------------------------------------------------------

class TestSingleDayRange:
    def test_rango_un_dia_devuelve_pedidos_de_ese_dia(self):
        """start == end debe incluir los pedidos de ese único día."""
        day = date(2026, 11, 10)
        result = filter_by_date_range(ORDERS, day, day)
        assert len(result) == 1, (
            f"Rango de un día debe devolver 1 pedido, se obtuvieron {len(result)}. "
            "Contrato violado: end es inclusive, por tanto start == end incluye ese día."
        )
        assert result[0]["createdAt"][:10] == "2026-11-10"

    def test_rango_un_dia_sin_pedidos(self):
        """Un rango de un día sin pedidos devuelve lista vacía, no error."""
        day = date(2025, 1, 1)
        result = filter_by_date_range(ORDERS, day, day)
        assert result == []


# ---------------------------------------------------------------------------
# Fechas invertidas (start > end)
# ---------------------------------------------------------------------------

class TestInvertedRange:
    def test_fechas_invertidas_lanza_valueerror(self):
        """start posterior a end debe lanzar ValueError, no devolver lista vacía."""
        with pytest.raises(ValueError):
            filter_by_date_range(
                ORDERS,
                date(2026, 11, 14),
                date(2026, 11, 8),
            )
