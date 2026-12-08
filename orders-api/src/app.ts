import express from 'express';
import type { Express } from 'express';

import { errorHandler, notFoundHandler } from './middleware/error-handler.js';
import type { OrderRepository } from './repositories/order-repository.js';
import { healthRoutes } from './routes/health.routes.js';
import { ordersRoutes } from './routes/orders.routes.js';
import { quotesRoutes } from './routes/quotes.routes.js';
import { reportsRoutes } from './routes/reports.routes.js';
import { OrderService } from './services/order-service.js';

export interface AppDependencies {
  repository: OrderRepository;
  now?: () => Date;
}

export function createApp({ repository, now }: AppDependencies): Express {
  const app = express();
  const orderService = new OrderService(repository, now);

  app.use(express.json());

  app.use(healthRoutes());
  app.use(quotesRoutes());
  app.use(ordersRoutes(orderService));
  app.use(reportsRoutes(repository));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
