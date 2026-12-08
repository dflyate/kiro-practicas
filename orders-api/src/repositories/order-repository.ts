import type { Order } from '../domain/order.js';

export interface OrderRepository {
  findAll(): Order[];
  findById(id: string): Order | undefined;
  save(order: Order): void;
  /** Devuelve el siguiente número de secuencia para ids y códigos de seguimiento. */
  nextSequence(): number;
}
