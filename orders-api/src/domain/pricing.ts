import { roundMoney } from './money.js';
import type { CustomerTier, Zone } from './order.js';

/**
 * Cálculo del costo de envío.
 *
 * Portado desde legacy-billing (TarifaCalc.java) durante la migración de 2026.
 */

export interface QuoteInput {
  weightKg: number;
  zone: Zone;
  declaredValue: number;
  express: boolean;
  fragile: boolean;
  customerTier: CustomerTier;
}

export interface QuoteBreakdown {
  baseFee: number;
  zoneMultiplier: number;
  freight: number;
  expressSurcharge: number;
  corporateDiscount: number;
  insurance: number;
  fragileFee: number;
  total: number;
}

const ZONE_MULTIPLIER: Record<Zone, number> = {
  LOCAL: 1,
  NACIONAL: 1.4,
  REGIONAL: 2.5,
};

const EXPRESS_RATE = 0.35;
const CORPORATE_DISCOUNT_RATE = 0.1;
const INSURANCE_THRESHOLD = 100;
const INSURANCE_RATE = 0.015;
const FRAGILE_FEE = 2;
const EXTRA_KG_FEE = 0.75;

/** Tarifa base según el tramo de peso. */
export function baseFeeForWeight(weightKg: number): number {
  if (weightKg < 1) return 3.5;
  if (weightKg < 5) return 6;
  if (weightKg < 20) return 12;
  return 12 + Math.ceil(weightKg - 20) * EXTRA_KG_FEE;
}

export function calculateQuote(input: QuoteInput): QuoteBreakdown {
  const baseFee = baseFeeForWeight(input.weightKg);
  const zoneMultiplier = ZONE_MULTIPLIER[input.zone];
  const freight = baseFee * zoneMultiplier;

  const expressSurcharge = input.express ? freight * EXPRESS_RATE : 0;

  const corporateDiscount =
    input.customerTier === 'CORPORATE' ? (freight + expressSurcharge) * CORPORATE_DISCOUNT_RATE : 0;

  const insurance =
    input.declaredValue > INSURANCE_THRESHOLD ? input.declaredValue * INSURANCE_RATE : 0;

  const fragileFee = input.fragile ? FRAGILE_FEE : 0;

  const total = roundMoney(freight + expressSurcharge - corporateDiscount + insurance + fragileFee);

  return {
    baseFee,
    zoneMultiplier,
    freight: roundMoney(freight),
    expressSurcharge: roundMoney(expressSurcharge),
    corporateDiscount: roundMoney(corporateDiscount),
    insurance: roundMoney(insurance),
    fragileFee,
    total,
  };
}

export function calculateShippingCost(input: QuoteInput): number {
  return calculateQuote(input).total;
}
