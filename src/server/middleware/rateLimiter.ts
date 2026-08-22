import { Request, Response, NextFunction } from 'express';

interface SessionUsage {
  totalEstimatedSpend: number;
  requestCount: number;
  lastRequestTime: number;
}

const sessionStore = new Map<string, SessionUsage>();

export function getSessionSpend(sessionId: string): number {
  return sessionStore.get(sessionId)?.totalEstimatedSpend || 0;
}

export function recordSessionSpend(sessionId: string, costUsd: number): void {
  const current = sessionStore.get(sessionId) || {
    totalEstimatedSpend: 0,
    requestCount: 0,
    lastRequestTime: Date.now(),
  };

  current.totalEstimatedSpend = Number((current.totalEstimatedSpend + costUsd).toFixed(6));
  current.requestCount += 1;
  current.lastRequestTime = Date.now();
  sessionStore.set(sessionId, current);
}

export function costCeilingGuard(req: Request, res: Response, next: NextFunction): void {
  const sessionId = (req.headers['x-session-id'] as string) || req.ip || 'anonymous';
  const customCeiling = req.body?.costCeiling ?? req.headers['x-cost-ceiling'];
  
  if (customCeiling !== undefined && customCeiling !== null && customCeiling !== '') {
    const ceilingValue = parseFloat(String(customCeiling));
    if (!isNaN(ceilingValue) && ceilingValue > 0) {
      const currentSpend = getSessionSpend(sessionId);
      if (currentSpend >= ceilingValue) {
        res.status(429).json({
          error: `Spend limit of $${ceilingValue.toFixed(4)} exceeded (Current session spend: $${currentSpend.toFixed(4)}). Increase or disable Cost Capping in Settings to continue.`,
          code: 'COST_CEILING_EXCEEDED',
          currentSpend,
          costCeiling: ceilingValue,
        });
        return;
      }
    }
  }

  next();
}
