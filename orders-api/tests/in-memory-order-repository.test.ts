import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import { InMemoryOrderRepository } from '../src/repositories/in-memory-order-repository.js';
import { buildDailySummary } from '../src/services/summary-service.js';

const SEED_NULL_DECLARED_VALUE = join(
  import.meta.dirname,
  'fixtures/seed-null-declared-value.json',
);

describe('InMemoryOrderRepository.fromSeedFile', () => {
  it('SOP-1431: carga un seed con declaredValue null sin lanzar TypeError en el resumen diario', () => {
    // El pedido ORD-TEST-001 tiene declaredValue: null (migración legacy).
    // Antes de la corrección, buildDailySummary lanzaba:
    //   TypeError: Cannot read properties of null (reading 'toFixed')
    const repository = InMemoryOrderRepository.fromSeedFile(SEED_NULL_DECLARED_VALUE);
    const orders = repository.findAll();

    expect(() => buildDailySummary(orders, '2026-11-10')).not.toThrow();
  });

  it('SOP-1431: un declaredValue null se normaliza a 0 al cargar el seed', () => {
    const repository = InMemoryOrderRepository.fromSeedFile(SEED_NULL_DECLARED_VALUE);
    const order = repository.findById('ORD-TEST-001');

    expect(order).toBeDefined();
    expect(order!.declaredValue).toBe(0);
  });

  it('SOP-1431: el resumen formatea el declaredValue del pedido migrado como $0.00', () => {
    const repository = InMemoryOrderRepository.fromSeedFile(SEED_NULL_DECLARED_VALUE);
    const summary = buildDailySummary(repository.findAll(), '2026-11-10');

    expect(summary.orders[0]?.declaredValue).toBe('$0.00');
  });
});
