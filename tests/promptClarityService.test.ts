import { describe, it, expect } from 'vitest';
import { checkPromptClarity } from '../src/server/services/promptClarityService';

describe('Prompt Clarity & Heuristics Service', () => {
  it('should detect empty or whitespace-only inputs as unclear', () => {
    expect(checkPromptClarity('').isClear).toBe(false);
    expect(checkPromptClarity('    ').isClear).toBe(false);
  });

  it('should flag keyboard mashes and gibberish', () => {
    const res = checkPromptClarity('asdfghjkl qwertyuiop zxcvbnm');
    expect(res.isClear).toBe(false);
    expect(res.reason).toBeDefined();
  });

  it('should flag single uninformative tokens or symbol strings', () => {
    expect(checkPromptClarity('???').isClear).toBe(false);
    expect(checkPromptClarity('12345').isClear).toBe(false);
  });

  it('should accept clear, informative user prompts', () => {
    const res = checkPromptClarity('Write a Python web scraper to fetch product titles and prices from an e-commerce page and export them as CSV.');
    expect(res.isClear).toBe(true);
  });

  it('should accept short actionable instructions', () => {
    const res = checkPromptClarity('Fix my SQL query');
    expect(res.isClear).toBe(true);
  });
});
