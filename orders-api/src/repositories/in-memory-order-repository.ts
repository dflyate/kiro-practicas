import { readFileSync } from 'node:fs';

import type { Order } from '../domain/order.js';
import type { OrderRepository } from './order-repository.js';

export class InMemoryOrderRepository implements OrderRepository {
  private readonly orders = new Map<string, Order>();
  private sequence = 0;

  /**
   * Carga los pedidos iniciales desde un archivo JSON.
   * Incluye los pedidos migrados desde legacy-billing, que ya vienen con el formato de la API.
   */
  static fromSeedFile(filePath: string): InMemoryOrderRepository {
    const seed = JSON.parse(readFileSync(filePath, 'utf8')) as Order[];
    const repository = new InMemoryOrderRepository();
    for (const order of seed) {
      // Los registros migrados desde legacy-billing pueden llegar sin valor declarado.
      // Se normaliza a 0, igual que el sistema de facturación anterior.
      const normalized: Order = {
        ...order,
        declaredValue: order.declaredValue ?? 0,
      };
      repository.orders.set(normalized.id, normalized);
    }
    repository.sequence = seed.length;
    return repository;
  }

  findAll(): Order[] {
    return [...this.orders.values()];
  }

  findById(id: string): Order | undefined {
    return this.orders.get(id);
  }

  save(order: Order): void {
    this.orders.set(order.id, order);
  }

  nextSequence(): number {
    this.sequence += 1;
    return this.sequence;
  }
}
