import { formatMoney, roundMoney } from '../domain/money.js';
import { ZONES } from '../domain/order.js';
import type { Order, Zone } from '../domain/order.js';

export interface ZoneSummary {
  orders: number;
  weightKg: number;
  revenue: string;
}

export interface DailySummary {
  date: string;
  totalOrders: number;
  totalRevenue: string;
  byZone: Record<Zone, ZoneSummary>;
  orders: Array<{
    trackingCode: string;
    zone: Zone;
    shippingCost: string;
    declaredValue: string;
  }>;
}

/** Resumen operativo de los pedidos creados en una fecha (AAAA-MM-DD, UTC). */
export function buildDailySummary(orders: Order[], date: string): DailySummary {
  const ordersOfTheDay = orders.filter((order) => order.createdAt.slice(0, 10) === date);

  const totals = Object.fromEntries(
    ZONES.map((zone) => [zone, { orders: 0, weightKg: 0, revenue: 0 }]),
  ) as Record<Zone, { orders: number; weightKg: number; revenue: number }>;

  for (const order of ordersOfTheDay) {
    const zoneTotals = totals[order.zone];
    zoneTotals.orders += 1;
    zoneTotals.weightKg += order.weightKg;
    zoneTotals.revenue += order.shippingCost;
  }

  const byZone = Object.fromEntries(
    ZONES.map((zone) => [
      zone,
      {
        orders: totals[zone].orders,
        weightKg: roundMoney(totals[zone].weightKg),
        revenue: formatMoney(totals[zone].revenue),
      },
    ]),
  ) as Record<Zone, ZoneSummary>;

  const totalRevenue = ordersOfTheDay.reduce((sum, order) => sum + order.shippingCost, 0);

  return {
    date,
    totalOrders: ordersOfTheDay.length,
    totalRevenue: formatMoney(totalRevenue),
    byZone,
    orders: ordersOfTheDay.map((order) => ({
      trackingCode: order.trackingCode,
      zone: order.zone,
      shippingCost: formatMoney(order.shippingCost),
      declaredValue: formatMoney(order.declaredValue),
    })),
  };
}
