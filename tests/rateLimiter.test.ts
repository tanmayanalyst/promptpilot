import { describe, it, expect } from 'vitest';
import { recordSessionSpend, getSessionSpend, costCeilingGuard } from '../src/server/middleware/rateLimiter';

describe('Cost Ceiling Rate Limiter Middleware', () => {
  it('should track session spend and reject requests when spend crosses ceiling', () => {
    const sessionId = 'test-session-123';
    
    // Initial spend is 0
    expect(getSessionSpend(sessionId)).toBe(0);

    // Record spend of $0.05
    recordSessionSpend(sessionId, 0.05);
    expect(getSessionSpend(sessionId)).toBe(0.05);

    // Mock Express Request, Response, Next
    const req: any = {
      headers: {
        'x-session-id': sessionId,
        'x-cost-ceiling': '0.04', // ceiling is lower than current spend $0.05
      },
      body: {},
      ip: '127.0.0.1',
    };

    let statusCode: number | null = null;
    let jsonResponse: any = null;
    let nextCalled = false;

    const res: any = {
      status: (code: number) => {
        statusCode = code;
        return res;
      },
      json: (data: any) => {
        jsonResponse = data;
        return res;
      },
    };

    const next = () => {
      nextCalled = true;
    };

    // Execute middleware
    costCeilingGuard(req, res, next);

    // Verify rejection
    expect(nextCalled).toBe(false);
    expect(statusCode).toBe(429);
    expect(jsonResponse.code).toBe('COST_CEILING_EXCEEDED');
    expect(jsonResponse.currentSpend).toBe(0.05);
    expect(jsonResponse.costCeiling).toBe(0.04);
    expect(jsonResponse.error).toContain('Spend limit of $0.0400 exceeded');
  });

  it('should allow requests when spend is within ceiling', () => {
    const sessionId = 'test-session-within';
    recordSessionSpend(sessionId, 0.01);

    const req: any = {
      headers: {
        'x-session-id': sessionId,
        'x-cost-ceiling': '1.00',
      },
      body: {},
      ip: '127.0.0.1',
    };

    let nextCalled = false;
    const res: any = {
      status: () => res,
      json: () => res,
    };
    const next = () => {
      nextCalled = true;
    };

    costCeilingGuard(req, res, next);
    expect(nextCalled).toBe(true);
  });
});
