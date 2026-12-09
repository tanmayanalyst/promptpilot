export type NavigationTab = 'optimize' | 'history' | 'templates' | 'drafts' | 'favorites' | 'settings' | 'about' | 'support';

export type CategoryType = 'Coding' | 'Marketing' | 'Creative' | 'Business' | 'Reasoning' | 'Data' | 'Academic';

export type ModelType = 
  | 'Gemini 3.7 Flash'
  | 'Gemini 3.1 Pro'
  | 'GPT-4o'
  | 'GPT-4'
  | 'Claude 3.5 Sonnet'
  | 'Claude 3 Opus'
  | 'DeepSeek-V3';

export type OptimizationGoal = 'Cost & Speed' | 'Max Quality' | 'Balanced' | 'Reasoning' | 'Coding';

export interface PromptLog {
  id: string;
  originalPrompt: string;
  optimizedPrompt: string;
  originalScore?: number; // 0.0 to 10.0 for raw user prompt
  enhancedScore?: number; // 0.0 to 10.0 for enhanced prompt
  score: number; // 0.0 to 10.0 (overall enhanced score)
  rawStrengths?: string[]; // 2-3 specific bullet points for where raw prompt is strong
  rawWeaknesses?: string[]; // 2-3 specific bullet points for where raw prompt is weak
  category: CategoryType;
  model: ModelType;
  timestamp: string;
  createdAt: number;
  originalTokens: number;
  optimizedTokens: number;
  isFavorite: boolean;
  scoreBreakdown?: {
    clarity?: number;
    specificity?: number;
    context?: number;
    efficiency?: number;
    robustness?: number;
  };
  techniquesApplied?: string[];
  rationale?: string;
  systemPrompt?: string;
}

export interface PromptTemplate {
  id: string;
  title: string;
  description: string;
  category: CategoryType;
  recommendedModel: ModelType;
  prompt: string;
  variables: string[];
  score: number;
  isCustom?: boolean;
  isFavorite?: boolean;
  tags: string[];
}

export interface PromptDraft {
  id: string;
  title: string;
  content: string;
  category: CategoryType;
  targetModel: ModelType;
  goal: OptimizationGoal;
  lastModified: number;
}

export interface AppSettings {
  apiKeys: {
    openai: string;
    anthropic: string;
    google: string;
    deepseek: string;
  };
  optimizationGoal: 'Cost & Speed' | 'Max Quality';
  autoFallback: boolean;
  defaultModel: ModelType;
  temperature: number;
  maxTokens: number;
  thinkingLevel: 'HIGH' | 'LOW' | 'MINIMAL';
  darkMode: boolean;
  theme?: 'dark' | 'light';
  advancedRouting: {
    enableCostCapping: boolean;
    maxCostPerQuery: number;
    enableLatencyOptimization: boolean;
  };
}

export interface OptimizePromptRequest {
  prompt: string;
  category?: CategoryType;
  targetModel?: ModelType;
  goal?: OptimizationGoal;
  customInstructions?: string;
}

export interface OptimizePromptResponse {
  optimizedPrompt: string;
  originalScore: number; // 0.0 to 10.0 for raw prompt
  enhancedScore: number; // 0.0 to 10.0 for enhanced prompt
  score: number; // overall rating out of 10 for the enhanced prompt
  rawStrengths: string[]; // 2-3 specific bullet points
  rawWeaknesses: string[]; // 2-3 specific bullet points
  originalTokens: number;
  optimizedTokens: number;
  techniquesApplied: string[];
  rationale: string;
  category: CategoryType;
  model: ModelType;
  isUnclear?: boolean;
  clarityReason?: string;
  claritySuggestion?: string;
  engine?: string; // e.g. 'local-offline' when the built-in local optimizer produced the result
  fallbackReason?: string;
  scoreBreakdown?: {
    clarity?: number;
    specificity?: number;
    context?: number;
    efficiency?: number;
    robustness?: number;
  };
}

export interface RunPromptRequest {
  prompt: string;
  systemPrompt?: string;
  temperature?: number;
  maxTokens?: number;
  model?: ModelType;
}

export interface RunPromptResponse {
  output: string;
  tokensUsed: number;
  latencyMs: number;
  model?: string;
  modelUsed?: string;
  status?: string;
  estimatedCostUsd?: number;
  finishReason?: string;
  timestamp?: string;
}
