import express, { Request, Response, NextFunction } from 'express';
import { apiRouter } from '../src/server/routes/apiRoutes';
import { requestLogger } from '../src/server/middleware/logger';

const app = express();

app.use(express.json({ limit: '10mb' }));
app.use(requestLogger);

// Mount modular API routes for both /api prefix and root serverless invocation
app.use('/api', apiRouter);
app.use(apiRouter);

// Global centralized error handler
app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
  console.error('[Unhandled Vercel Serverless Error]', err);
  res.status(err.status || 500).json({
    error: err.message || 'Internal Server Error',
    code: err.code || 'INTERNAL_ERROR',
  });
});

export default app;
