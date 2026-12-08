import { Router } from 'express';

import type { OrderRepository } from '../repositories/order-repository.js';
import { buildDailySummary } from '../services/summary-service.js';

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function reportsRoutes(repository: OrderRepository): Router {
  const router = Router();

  router.get('/reports/daily-summary', (req, res) => {
    const date = req.query.date;
    if (typeof date !== 'string' || !DATE_PATTERN.test(date)) {
      res.status(400).json({
        error: 'ValidationError',
        details: [{ field: 'date', message: 'Indica la fecha con el formato AAAA-MM-DD.' }],
      });
      return;
    }
    res.json(buildDailySummary(repository.findAll(), date));
  });

  return router;
}
