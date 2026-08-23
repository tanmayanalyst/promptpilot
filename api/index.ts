import express, { Request, Response, NextFunction } from 'express';
import { apiRouter } from '../src/server/routes/apiRoutes';
import { requestLogger } from '../src/server/middleware/logger';

const app = express();

app.use(express.json({ limit: '10mb' }));
app.use(requestLogger);

// Normalize incoming URL path for Vercel Serverless routing
// Ensures /api/verify-key, /api/health, /verify-key, etc. all route correctly
app.use((req, _res, next) => {
  if (req.url.startsWith('/api')) {
    req.url = req.url.replace(/^\/api/, '') || '/';
  }
  next();
});

// Mount modular API routes on root
app.use('/', apiRouter);

// Centralized 404 handler for API routes: always return JSON, never HTML
app.all('*', (req: Request, res: Response) => {
  res.status(404).json({
    error: `API route not found: ${req.method} ${req.url}`,
    code: 'ROUTE_NOT_FOUND',
  });
});

// Centralized error handler
app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
  console.error('[Unhandled Vercel Serverless Error]', err);
  res.status(err.status || 500).json({
    error: err.message || 'Internal Server Error',
    code: err.code || 'INTERNAL_ERROR',
  });
});

export default app;
