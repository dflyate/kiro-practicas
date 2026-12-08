import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';

import { createApp } from '../src/app.js';
import { InMemoryOrderRepository } from '../src/repositories/in-memory-order-repository.js';
import type { Express } from 'express';

const FIXED_NOW = new Date('2026-11-12T15:30:00.000Z');

const validOrder = {
  customerId: 'C-1001',
  recipientName: 'María Hernández',
  destinationCity: 'Santa Ana',
  zone: 'NACIONAL',
  weightKg: 3,
  declaredValue: 50,
  express: false,
  fragile: false,
};

describe('orders API', () => {
  let app: Express;

  beforeEach(() => {
    app = createApp({ repository: new InMemoryOrderRepository(), now: () => FIXED_NOW });
  });

  it('GET /health responde ok', async () => {
    const response = await request(app).get('/health');
    expect(response.status).toBe(200);
    expect(response.body.status).toBe('ok');
  });

  it('POST /quotes devuelve el desglose de la cotización', async () => {
    const response = await request(app)
      .post('/quotes')
      .send({ weightKg: 3, zone: 'NACIONAL' });

    expect(response.status).toBe(200);
    expect(response.body.total).toBe(8.4);
  });

  it('POST /orders crea un pedido con costo y código de seguimiento', async () => {
    const response = await request(app).post('/orders').send(validOrder);

    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({
      id: 'ORD-000001',
      status: 'CREATED',
      customerTier: 'STANDARD',
      shippingCost: 8.4,
      createdAt: '2026-11-12T15:30:00.000Z',
    });
    expect(response.body.trackingCode).toMatch(/^CE-261112-000001-[0-9K]$/);
  });

  it('GET /orders/:id devuelve un pedido existente', async () => {
    const created = await request(app).post('/orders').send(validOrder);
    const response = await request(app).get(`/orders/${created.body.id}`);

    expect(response.status).toBe(200);
    expect(response.body.recipientName).toBe('María Hernández');
  });

  it('GET /orders/:id responde 404 si el pedido no existe', async () => {
    const response = await request(app).get('/orders/ORD-999999');
    expect(response.status).toBe(404);
  });

  it('GET /orders filtra por zona', async () => {
    await request(app).post('/orders').send(validOrder);
    await request(app).post('/orders').send({ ...validOrder, zone: 'LOCAL' });

    const response = await request(app).get('/orders').query({ zone: 'LOCAL' });

    expect(response.status).toBe(200);
    expect(response.body.count).toBe(1);
    expect(response.body.orders[0].zone).toBe('LOCAL');
  });

  it('POST /orders rechaza datos inválidos', async () => {
    const response = await request(app)
      .post('/orders')
      .send({ ...validOrder, weightKg: -2, zone: 'MARTE' });

    expect(response.status).toBe(400);
    expect(response.body.error).toBe('ValidationError');
    const fields = response.body.details.map((detail: { field: string }) => detail.field);
    expect(fields).toEqual(expect.arrayContaining(['weightKg', 'zone']));
  });

  it('GET /reports/daily-summary resume los pedidos del día', async () => {
    await request(app).post('/orders').send(validOrder);
    await request(app).post('/orders').send({ ...validOrder, zone: 'LOCAL', declaredValue: 0 });

    const response = await request(app)
      .get('/reports/daily-summary')
      .query({ date: '2026-11-12' });

    expect(response.status).toBe(200);
    expect(response.body.totalOrders).toBe(2);
    expect(response.body.totalRevenue).toBe('$14.40');
    expect(response.body.byZone.NACIONAL.orders).toBe(1);
  });

  it('GET /reports/daily-summary valida el formato de la fecha', async () => {
    const response = await request(app).get('/reports/daily-summary').query({ date: '12/11/2026' });
    expect(response.status).toBe(400);
  });
});
