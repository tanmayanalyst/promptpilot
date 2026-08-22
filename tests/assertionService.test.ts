import { describe, it, expect } from 'vitest';
import { evaluateAssertions, AssertionRule } from '../src/server/services/assertionService';

describe('Assertion Testing & Validation Engine', () => {
  it('should evaluate keyword inclusion and exclusion correctly', () => {
    const output = 'The server responded with HTTP status 200 and data payload.';
    const rules: AssertionRule[] = [
      {
        id: 'r1',
        type: 'contains_keyword',
        description: 'Should contain HTTP status',
        expectedValue: 'status 200',
        caseSensitive: false,
      },
      {
        id: 'r2',
        type: 'excludes_keyword',
        description: 'Should not contain Error',
        expectedValue: 'Error 500',
        caseSensitive: false,
      },
    ];

    const result = evaluateAssertions(output, rules);
    expect(result.allPassed).toBe(true);
    expect(result.passedCount).toBe(2);
    expect(result.scorePercent).toBe(100);
  });

  it('should evaluate regex patterns against output', () => {
    const output = 'Session token: tk_live_891238123abc';
    const rules: AssertionRule[] = [
      {
        id: 'r3',
        type: 'regex_match',
        description: 'Match live token format',
        expectedValue: '^Session token: tk_[a-z0-9_]+',
        caseSensitive: false,
      },
    ];

    const result = evaluateAssertions(output, rules);
    expect(result.allPassed).toBe(true);
  });

  it('should validate JSON payload output', () => {
    const validJsonOutput = 'Here is the result:\n```json\n{"status": "ok", "items": [1, 2, 3]}\n```';
    const invalidJsonOutput = 'Here is text without JSON braces.';

    const jsonRule: AssertionRule[] = [
      {
        id: 'r4',
        type: 'json_schema',
        description: 'Must parse valid JSON',
        expectedValue: '',
      },
    ];

    expect(evaluateAssertions(validJsonOutput, jsonRule).allPassed).toBe(true);
    expect(evaluateAssertions(invalidJsonOutput, jsonRule).allPassed).toBe(false);
  });

  it('should validate character length boundaries', () => {
    const text = 'Hello world from PromptPilot studio!';
    const rules: AssertionRule[] = [
      {
        id: 'r5',
        type: 'length_bounds',
        description: 'Length within 10 to 100 chars',
        expectedValue: '',
        min: 10,
        max: 100,
      },
    ];

    expect(evaluateAssertions(text, rules).allPassed).toBe(true);
  });
});
