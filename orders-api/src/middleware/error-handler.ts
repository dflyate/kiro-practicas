import type { ErrorRequestHandler, RequestHandler } from 'express';

export const notFoundHandler: RequestHandler = (req, res) => {
  res.status(404).json({ error: 'NotFound', message: `Ruta no encontrada: ${req.method} ${req.path}` });
};

export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  console.error(`[error] ${req.method} ${req.originalUrl}`);
  console.error(err);
  res.status(500).json({ error: 'InternalServerError', message: 'Error interno del servidor.' });
};
