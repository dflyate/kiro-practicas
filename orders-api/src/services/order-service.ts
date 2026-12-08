import type { CreateOrderInput, Order, OrderStatus, Zone } from '../domain/order.js';
import { calculateShippingCost } from '../domain/pricing.js';
import { buildTrackingCode } from '../domain/tracking-code.js';
import type { OrderRepository } from '../repositories/order-repository.js';

export interface OrderFilter {
  status?: OrderStatus;
  zone?: Zone;
}

export class OrderService {
  private readonly repository: OrderRepository;
  private readonly now: () => Date;

  constructor(repository: OrderRepository, now: () => Date = () => new Date()) {
    this.repository = repository;
    this.now = now;
  }

  create(input: CreateOrderInput): Order {
    const createdAt = this.now();
    const sequence = this.repository.nextSequence();

    const order: Order = {
      id: `ORD-${String(sequence).padStart(6, '0')}`,
      trackingCode: buildTrackingCode(createdAt, sequence),
      ...input,
      shippingCost: calculateShippingCost(input),
      status: 'CREATED',
      createdAt: createdAt.toISOString(),
    };

    this.repository.save(order);
    return order;
  }

  getById(id: string): Order | undefined {
    return this.repository.findById(id);
  }

  list(filter: OrderFilter = {}): Order[] {
    return this.repository
      .findAll()
      .filter((order) => (filter.status ? order.status === filter.status : true))
      .filter((order) => (filter.zone ? order.zone === filter.zone : true));
  }
}
