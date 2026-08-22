import { describe, it, expect } from 'vitest';
import { estimateCost } from '../src/server/services/modelEvaluationService';

describe('Model Evaluation and Pricing Service', () => {
  it('should calculate cost accurately based on input and output tokens', () => {
    // 1,000,000 input tokens on Gemini 3.7 Flash ($0.10) + 1,000,000 output tokens ($0.40)
    const costFlash = estimateCost('gemini-3.7-flash', 1_000_000, 1_000_000);
    expect(costFlash).toBeCloseTo(0.50, 4);

    // Smaller batch: 10,000 input tokens + 2,000 output tokens
    const smallCost = estimateCost('gemini-3.7-flash', 10_000, 2_000);
    expect(smallCost).toBeGreaterThan(0);
    expect(smallCost).toBeLessThan(0.01);
  });

  it('should calculate higher rates for flagship reasoning models like GPT-4o', () => {
    const costGpt = estimateCost('gpt-4o', 100_000, 50_000);
    const costFlash = estimateCost('gemini-3.7-flash', 100_000, 50_000);
    expect(costGpt).toBeGreaterThan(costFlash);
  });
});
