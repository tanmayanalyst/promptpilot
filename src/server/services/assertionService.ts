export type AssertionType =
  | 'regex_match'
  | 'json_schema'
  | 'contains_keyword'
  | 'excludes_keyword'
  | 'length_bounds'
  | 'starts_with'
  | 'ends_with';

export interface AssertionRule {
  id: string;
  type: AssertionType;
  description: string;
  expectedValue: string;
  min?: number;
  max?: number;
  caseSensitive?: boolean;
}

export interface AssertionResultItem {
  id: string;
  type: AssertionType;
  description: string;
  passed: boolean;
  actual?: string;
  expected?: string;
  error?: string;
}

export interface AssertionEvaluationResponse {
  passedCount: number;
  failedCount: number;
  totalCount: number;
  allPassed: boolean;
  scorePercent: number;
  results: AssertionResultItem[];
}

export function evaluateAssertions(
  output: string,
  rules: AssertionRule[]
): AssertionEvaluationResponse {
  const text = output || '';
  const results: AssertionResultItem[] = [];

  for (const rule of rules) {
    let passed = false;
    let actualValue = '';
    let errorMessage: string | undefined;

    try {
      switch (rule.type) {
        case 'regex_match': {
          const flags = rule.caseSensitive ? '' : 'i';
          const regex = new RegExp(rule.expectedValue, flags);
          passed = regex.test(text);
          actualValue = passed ? 'Matched regex pattern' : 'Pattern did not match output';
          break;
        }

        case 'contains_keyword': {
          const needle = rule.caseSensitive ? rule.expectedValue : rule.expectedValue.toLowerCase();
          const haystack = rule.caseSensitive ? text : text.toLowerCase();
          passed = haystack.includes(needle);
          actualValue = passed ? `Found "${rule.expectedValue}"` : `Missing "${rule.expectedValue}"`;
          break;
        }

        case 'excludes_keyword': {
          const needle = rule.caseSensitive ? rule.expectedValue : rule.expectedValue.toLowerCase();
          const haystack = rule.caseSensitive ? text : text.toLowerCase();
          passed = !haystack.includes(needle);
          actualValue = passed ? `Correctly excluded "${rule.expectedValue}"` : `Found forbidden keyword "${rule.expectedValue}"`;
          break;
        }

        case 'json_schema': {
          const jsonStart = text.indexOf('{');
          const jsonEnd = text.lastIndexOf('}');
          if (jsonStart !== -1 && jsonEnd !== -1 && jsonEnd > jsonStart) {
            const cleanJson = text.slice(jsonStart, jsonEnd + 1);
            JSON.parse(cleanJson);
            passed = true;
            actualValue = 'Valid well-formed JSON payload parsed successfully';
          } else {
            passed = false;
            actualValue = 'No valid JSON object detected in output';
          }
          break;
        }

        case 'length_bounds': {
          const charCount = text.length;
          const wordCount = text.trim().split(/\s+/).filter(Boolean).length;
          const min = rule.min ?? 0;
          const max = rule.max ?? Infinity;
          passed = charCount >= min && charCount <= max;
          actualValue = `${charCount} chars (${wordCount} words)`;
          break;
        }

        case 'starts_with': {
          const prefix = rule.caseSensitive ? rule.expectedValue : rule.expectedValue.toLowerCase();
          const target = rule.caseSensitive ? text.trim() : text.trim().toLowerCase();
          passed = target.startsWith(prefix);
          actualValue = passed ? `Starts with "${rule.expectedValue}"` : `Starts with "${text.slice(0, 20)}..."`;
          break;
        }

        case 'ends_with': {
          const suffix = rule.caseSensitive ? rule.expectedValue : rule.expectedValue.toLowerCase();
          const target = rule.caseSensitive ? text.trim() : text.trim().toLowerCase();
          passed = target.endsWith(suffix);
          actualValue = passed ? `Ends with "${rule.expectedValue}"` : `Ends with "...${text.slice(-20)}"`;
          break;
        }

        default:
          passed = true;
          actualValue = 'Custom check executed';
      }
    } catch (err: any) {
      passed = false;
      errorMessage = err?.message || 'Rule evaluation failed';
      actualValue = 'Evaluation Error';
    }

    results.push({
      id: rule.id,
      type: rule.type,
      description: rule.description,
      passed,
      actual: actualValue,
      expected: rule.expectedValue,
      error: errorMessage,
    });
  }

  const passedCount = results.filter((r) => r.passed).length;
  const failedCount = results.length - passedCount;
  const scorePercent = results.length > 0 ? Math.round((passedCount / results.length) * 100) : 100;

  return {
    passedCount,
    failedCount,
    totalCount: results.length,
    allPassed: failedCount === 0,
    scorePercent,
    results,
  };
}
