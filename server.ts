import express, { Request, Response, NextFunction } from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { SERVER_CONFIG, validateEnvironment } from './src/server/config';
import { requestLogger } from './src/server/middleware/logger';
import { apiRouter } from './src/server/routes/apiRoutes';

// 1. Boot-time environment validation
validateEnvironment({ failFast: false });

const app = express();
const PORT = SERVER_CONFIG.port;

// 2. Core middleware
app.use(express.json({ limit: '10mb' }));
app.use(requestLogger);

// 3. Mount modular API routes
app.use('/api', apiRouter);

// 4. Vite Dev Middleware / Production Static Server
async function bootstrapServer() {
  if (SERVER_CONFIG.nodeEnv !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  // 5. Global centralized error handler
  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    console.error('[Unhandled Server Error]', err);
    res.status(err.status || 500).json({
      error: err.message || 'Internal Server Error',
      code: err.code || 'INTERNAL_ERROR',
    });
  });

  // 6. Start listening
  const server = app.listen(PORT, SERVER_CONFIG.host, () => {
    console.log(`PromptPilot Intelligence Orchestrator server running on http://localhost:${PORT}`);
  });

  // 7. Graceful shutdown handler
  const handleShutdown = (signal: string) => {
    console.log(`\n[Server] Received ${signal}. Gracefully closing HTTP server...`);
    server.close(() => {
      console.log('[Server] HTTP server closed cleanly. Exiting.');
      process.exit(0);
    });
  };

  process.on('SIGTERM', () => handleShutdown('SIGTERM'));
  process.on('SIGINT', () => handleShutdown('SIGINT'));
}

bootstrapServer().catch((err) => {
  console.error('[Fatal Bootstrap Error]', err);
  process.exit(1);
});
