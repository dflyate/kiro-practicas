import { describe, expect, it } from 'vitest';

import { baseFeeForWeight, calculateQuote, calculateShippingCost } from '../src/domain/pricing.js';
import type { QuoteInput } from '../src/domain/pricing.js';

const base: QuoteInput = {
  weightKg: 3,
  zone: 'LOCAL',
  declaredValue: 0,
  express: false,
  fragile: false,
  customerTier: 'STANDARD',
};

describe('baseFeeForWeight', () => {
  it('cobra la tarifa de cada tramo de peso', () => {
    expect(baseFeeForWeight(0.5)).toBe(3.5);
    expect(baseFeeForWeight(3)).toBe(6);
    expect(baseFeeForWeight(10)).toBe(12);
  });

  it('cobra 0.75 por cada kg adicional por encima de 20 kg', () => {
    expect(baseFeeForWeight(25)).toBe(15.75);
    expect(baseFeeForWeight(20.2)).toBe(12.75);
  });
});

describe('calculateShippingCost', () => {
  it('aplica el multiplicador de zona', () => {
    expect(calculateShippingCost({ ...base, zone: 'LOCAL' })).toBe(6);
    expect(calculateShippingCost({ ...base, zone: 'NACIONAL' })).toBe(8.4);
    expect(calculateShippingCost({ ...base, weightKg: 10, zone: 'REGIONAL' })).toBe(30);
  });

  it('suma el recargo express sobre el flete', () => {
    expect(calculateShippingCost({ ...base, express: true })).toBe(8.1);
  });

  it('aplica el descuento corporativo', () => {
    const cost = calculateShippingCost({
      ...base,
      weightKg: 10,
      zone: 'NACIONAL',
      customerTier: 'CORPORATE',
    });
    expect(cost).toBe(15.12);
  });

  it('cobra seguro cuando el valor declarado supera 100', () => {
    expect(calculateShippingCost({ ...base, weightKg: 0.5, declaredValue: 250 })).toBe(7.25);
    expect(calculateShippingCost({ ...base, weightKg: 0.5, declaredValue: 80 })).toBe(3.5);
  });

  it('suma el cargo por paquete frágil', () => {
    expect(calculateShippingCost({ ...base, fragile: true })).toBe(8);
  });
});

describe('calculateQuote', () => {
  it('devuelve el desglose completo', () => {
    const quote = calculateQuote({
      weightKg: 10,
      zone: 'NACIONAL',
      declaredValue: 400,
      express: true,
      fragile: true,
      customerTier: 'CORPORATE',
    });

    expect(quote).toEqual({
      baseFee: 12,
      zoneMultiplier: 1.4,
      freight: 16.8,
      expressSurcharge: 5.88,
      corporateDiscount: 2.27,
      insurance: 6,
      fragileFee: 2,
      total: 28.41,
    });
  });
});
