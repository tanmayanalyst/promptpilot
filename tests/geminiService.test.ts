import { describe, it, expect } from 'vitest';
import { deduplicateTechniqueTags, formatApiError } from '../src/server/services/geminiService';

describe('Gemini Service & Utilities', () => {
  it('should deduplicate and clean technique tags', () => {
    const raw = ['Role-Based Prompting', 'Role-Based Prompting', 'Few-Shot Exemplars', 'Role-based prompting'];
    const cleaned = deduplicateTechniqueTags(raw);
    expect(cleaned.length).toBe(2);
    expect(cleaned).toContain('Role-Based Prompting');
    expect(cleaned).toContain('Few-Shot Exemplars');
  });

  it('should format rate limit 429 errors clearly', () => {
    const err = { status: 429, message: 'Resource exhausted: rate limit exceeded' };
    const formatted = formatApiError(err);
    expect(formatted.status).toBe(429);
    expect(formatted.code).toBe('RATE_LIMITED');
  });

  it('should format missing API key errors clearly', () => {
    const err = { message: 'API_KEY_INVALID' };
    const formatted = formatApiError(err);
    expect(formatted.status).toBe(401);
    expect(formatted.code).toBe('UNAUTHENTICATED');
  });
});
