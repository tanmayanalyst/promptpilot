export interface HealthResponse {
  status: 'ok' | 'error';
  hasGeminiKey: boolean;
  keyType: 'Gemini' | 'None';
  maskedKey: string;
  keyPrefix: string;
  timestamp: string;
}

export interface VerifyKeyRequest {
  apiKey?: string;
  provider?: 'google' | 'openai' | 'anthropic' | 'deepseek' | string;
}

export interface VerifyKeyResponse {
  valid: boolean;
  provider: string;
  keyType?: string;
  keyPrefix?: string;
  isCustom?: boolean;
  message?: string;
  error?: string;
}

export interface OptimizeRequest {
  prompt: string;
  category?: string;
  targetModel?: string;
  goal?: string;
  customInstructions?: string;
  apiKey?: string;
  apiKeys?: {
    google?: string;
    openai?: string;
    anthropic?: string;
    deepseek?: string;
  };
}

export interface OptimizeResponse {
  isUnclear?: boolean;
  originalScore: number;
  enhancedScore: number;
  score: number;
  rawStrengths: string[];
  rawWeaknesses: string[];
  optimizedPrompt: string;
  techniquesApplied: string[];
  rationale: string;
  originalTokens: number;
  optimizedTokens: number;
  category: string;
  model: string;
  engine?: string;
  fallbackReason?: string;
  clarityReason?: string;
  claritySuggestion?: string;
}

export interface RunPromptRequest {
  prompt: string;
  systemPrompt?: string;
  model?: string;
  temperature?: number;
  maxOutputTokens?: number;
  apiKey?: string;
  apiKeys?: {
    google?: string;
    openai?: string;
    anthropic?: string;
    deepseek?: string;
  };
}

export interface RunPromptResponse {
  output: string;
  latencyMs: number;
  tokensUsed: number;
  modelUsed: string;
  finishReason?: string;
  timestamp: string;
  status: 'success' | 'partial' | 'error';
}

export interface CompareModelsRequest {
  prompt: string;
  systemPrompt?: string;
  models?: string[];
  apiKey?: string;
  apiKeys?: {
    google?: string;
    openai?: string;
    anthropic?: string;
    deepseek?: string;
  };
}

export interface ModelBenchmarkResult {
  id: string;
  name: string;
  badge: string;
  color: string;
  output: string;
  latencyMs: number;
  tokensUsed: number;
  modelUsed?: string;
  status: 'success' | 'partial' | 'error';
}

export interface CompareModelsResponse {
  results: ModelBenchmarkResult[];
  comparedCount: number;
  timestamp: string;
}
