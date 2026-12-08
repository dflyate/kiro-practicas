import { Router } from 'express';

import { calculateQuote } from '../domain/pricing.js';
import { validateQuoteRequest } from '../domain/validators.js';

export function quotesRoutes(): Router {
  const router = Router();

  router.post('/quotes', (req, res) => {
    const validation = validateQuoteRequest(req.body);
    if (!validation.ok) {
      res.status(400).json({ error: 'ValidationError', details: validation.errors });
      return;
    }
    res.json(calculateQuote(validation.value));
  });

  return router;
}
