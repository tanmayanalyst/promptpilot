import { PromptLog, PromptTemplate, AppSettings, PromptDraft } from '../types';

// Clean initial logs - no dummy or mock runs; clean state for user prompts
export const INITIAL_LOGS: PromptLog[] = [];

export const INITIAL_TEMPLATES: PromptTemplate[] = [
  {
    id: 'tpl-1',
    title: 'Full-Stack Component Architect',
    description: 'Generates production-ready, clean TypeScript React components with accessible styling and error boundaries.',
    category: 'Coding',
    recommendedModel: 'Gemini 3.7 Flash',
    score: 9.7,
    tags: ['React', 'TypeScript', 'Tailwind', 'Accessibility'],
    variables: ['Component Name', 'Props Description', 'Styling Library'],
    prompt: `You are a Principal Frontend Architect. Create a modular, highly accessible {{Component Name}} component in TypeScript React.

Requirements:
- Target Styling: {{Styling Library}}
- Expected Props: {{Props Description}}
- Adhere strictly to WAI-ARIA standards with keyboard navigation.
- Implement defensive fallback UI and strict typing (no 'any').
- Provide clean usage examples and unit test outlines.`,
  },
  {
    id: 'tpl-2',
    title: 'High-Conversion SaaS Landing Page Copy',
    description: 'Drafts high-intent value propositions, hero headlines, and customer objection busters.',
    category: 'Marketing',
    recommendedModel: 'Claude 3.5 Sonnet',
    score: 9.5,
    tags: ['Copywriting', 'Conversion', 'SaaS', 'Hero Section'],
    variables: ['Product Name', 'Target ICP', 'Core Value Prop'],
    prompt: `Act as a legendary direct-response copywriter. Craft conversion-optimized landing page copy for {{Product Name}}, tailored to {{Target ICP}}.

Key Value Proposition: {{Core Value Prop}}

Deliverables:
1. 3 High-Impact Hero Headlines with subheaders (testing curiosity, direct benefit, and social proof angles).
2. Bulleted feature-to-benefit translations focusing on time/money saved.
3. 3 Objection-busting FAQ entries.
4. Primary and secondary Call-To-Action button copy.`,
  },
  {
    id: 'tpl-3',
    title: 'Executive Decision Memo (Amazon 6-Pager Style)',
    description: 'Formats complex technical or business dilemmas into clear, concise executive narratives.',
    category: 'Business',
    recommendedModel: 'GPT-4o',
    score: 9.6,
    tags: ['Strategy', 'Leadership', 'Decision Matrix', 'Amazon Style'],
    variables: ['Proposal Subject', 'Primary Problem', 'Recommended Solution'],
    prompt: `You are a Chief of Staff at a Fortune 50 company. Draft an executive decision memo regarding: {{Proposal Subject}}.

Core Problem Context: {{Primary Problem}}
Proposed Initiative: {{Recommended Solution}}

Structure:
- 1. Executive Summary & Core Ask
- 2. Background & Strategic Alignment
- 3. Proposed Solution & Architecture
- 4. Financial & Operational Impact
- 5. Key Risks, Pre-Mortem & Mitigation Strategy
- 6. Clear Decision Matrix & Recommendation`,
  },
  {
    id: 'tpl-4',
    title: 'Database Schema & Query Optimizer',
    description: 'Designs normalized SQL schemas with optimized indexes, foreign keys, and performant query examples.',
    category: 'Data',
    recommendedModel: 'Gemini 3.7 Flash',
    score: 9.4,
    tags: ['PostgreSQL', 'Indexes', 'Schema Design', 'Performance'],
    variables: ['Domain Model', 'Expected Scale', 'Key Query Patterns'],
    prompt: `You are a Principal Database Administrator. Design an optimized PostgreSQL schema for {{Domain Model}}.

Context & Scale: {{Expected Scale}}
Crucial Query Access Patterns: {{Key Query Patterns}}

Provide:
1. Complete DDL with constraints, UUID primary keys, and appropriate data types.
2. Indexing strategy (covering indexes, partial indexes where advantageous).
3. EXPLAIN ANALYZE tuning advice for the primary queries.`,
  },
  {
    id: 'tpl-5',
    title: 'Chain-of-Thought Algorithmic Solver',
    description: 'Enforces step-by-step rigorous logical deduction, mathematical proofs, and constraint checking.',
    category: 'Reasoning',
    recommendedModel: 'Gemini 3.1 Pro',
    score: 9.8,
    tags: ['Logic', 'Chain-of-Thought', 'Algorithms', 'Verification'],
    variables: ['Problem Statement', 'Constraints', 'Expected Time Complexity'],
    prompt: `You are a Theoretical Computer Scientist. Solve the following algorithmic challenge using rigorous step-by-step reasoning:

Problem: {{Problem Statement}}
Constraints: {{Constraints}}
Target Complexity: {{Expected Time Complexity}}

Process:
- Step 1: Restate the problem and define all invariants.
- Step 2: Explore naive approach and articulate bottlenecks.
- Step 3: Propose optimal data structure/algorithm.
- Step 4: Step-by-step mathematical proof of correctness.
- Step 5: Clean, commented implementation with time/space complexity analysis.`,
  }
];

export const INITIAL_DRAFTS: PromptDraft[] = [];

export const DEFAULT_SETTINGS: AppSettings = {
  apiKeys: {
    openai: '',
    anthropic: '',
    google: '',
    deepseek: '',
  },
  optimizationGoal: 'Cost & Speed',
  autoFallback: true,
  defaultModel: 'Gemini 3.7 Flash',
  temperature: 0.7,
  maxTokens: 2048,
  thinkingLevel: 'HIGH',
  darkMode: true,
  theme: 'dark',
  advancedRouting: {
    enableCostCapping: true,
    maxCostPerQuery: 0.05,
    enableLatencyOptimization: true,
  },
};
