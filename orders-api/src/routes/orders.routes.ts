import { Router } from 'express';

import { ORDER_STATUSES, ZONES } from '../domain/order.js';
import type { OrderStatus, Zone } from '../domain/order.js';
import { validateCreateOrder } from '../domain/validators.js';
import type { OrderService } from '../services/order-service.js';

function parseStatus(value: unknown): OrderStatus | undefined {
  return (ORDER_STATUSES as readonly string[]).includes(value as string)
    ? (value as OrderStatus)
    : undefined;
}

function parseZone(value: unknown): Zone | undefined {
  return (ZONES as readonly string[]).includes(value as string) ? (value as Zone) : undefined;
}

export function ordersRoutes(orderService: OrderService): Router {
  const router = Router();

  router.post('/orders', (req, res) => {
    const validation = validateCreateOrder(req.body);
    if (!validation.ok) {
      res.status(400).json({ error: 'ValidationError', details: validation.errors });
      return;
    }
    const order = orderService.create(validation.value);
    res.status(201).json(order);
  });

  router.get('/orders', (req, res) => {
    const orders = orderService.list({
      status: parseStatus(req.query.status),
      zone: parseZone(req.query.zone),
    });
    res.json({ count: orders.length, orders });
  });

  router.get('/orders/:id', (req, res) => {
    const order = orderService.getById(req.params.id);
    if (!order) {
      res.status(404).json({ error: 'NotFound', message: 'Pedido no encontrado.' });
      return;
    }
    res.json(order);
  });

  return router;
}
