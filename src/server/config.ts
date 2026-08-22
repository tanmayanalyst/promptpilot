import dotenv from 'dotenv';
dotenv.config();

export interface ModelConfig {
  id: string;
  name: string;
  provider: 'google' | 'openai' | 'anthropic' | 'deepseek';
  contextWindow: number;
  inputPricePerMillion: number;
  outputPricePerMillion: number;
  badge?: string;
  color?: string;
  isDefault?: boolean;
}

export const MODEL_REGISTRY: Record<string, ModelConfig> = {
  'gemini-3.7-flash': {
    id: 'gemini-3.7-flash',
    name: 'Gemini 3.7 Flash',
    provider: 'google',
    contextWindow: 1048576,
    inputPricePerMillion: 0.10,
    outputPricePerMillion: 0.40,
    badge: 'Ultra Fast',
    color: '#4E82EE',
    isDefault: true,
  },
  'gemini-3.6-flash': {
    id: 'gemini-3.6-flash',
    name: 'Gemini 3.6 Flash',
    provider: 'google',
    contextWindow: 1048576,
    inputPricePerMillion: 0.075,
    outputPricePerMillion: 0.30,
    badge: 'Fast',
    color: '#4E82EE',
  },
  'gemini-3.5-flash-lite': {
    id: 'gemini-3.5-flash-lite',
    name: 'Gemini 3.5 Flash Lite',
    provider: 'google',
    contextWindow: 1048576,
    inputPricePerMillion: 0.05,
    outputPricePerMillion: 0.20,
    badge: 'Economical',
    color: '#4E82EE',
  },
  'gemini-3.1-pro-preview': {
    id: 'gemini-3.1-pro-preview',
    name: 'Gemini 3.1 Pro',
    provider: 'google',
    contextWindow: 2097152,
    inputPricePerMillion: 1.25,
    outputPricePerMillion: 5.00,
    badge: 'Deep Reasoning',
    color: '#818CF8',
  },
  'gpt-4o': {
    id: 'gpt-4o',
    name: 'GPT-4o',
    provider: 'openai',
    contextWindow: 128000,
    inputPricePerMillion: 2.50,
    outputPricePerMillion: 10.00,
    badge: 'Omni Reasoning',
    color: '#10A37F',
  },
  'claude-3-5-sonnet': {
    id: 'claude-3-5-sonnet',
    name: 'Claude 3.5 Sonnet',
    provider: 'anthropic',
    contextWindow: 200000,
    inputPricePerMillion: 3.00,
    outputPricePerMillion: 15.00,
    badge: 'Coding & Analysis',
    color: '#D97706',
  },
  'deepseek-v3': {
    id: 'deepseek-v3',
    name: 'DeepSeek-V3',
    provider: 'deepseek',
    contextWindow: 64000,
    inputPricePerMillion: 0.14,
    outputPricePerMillion: 0.28,
    badge: 'Open Architecture',
    color: '#0284C7',
  },
};

export const FALLBACK_MODELS: string[] = [
  'gemini-3.7-flash',
  'gemini-3.6-flash',
  'gemini-3.5-flash-lite',
  'gemini-3.1-pro-preview',
];

export const DEFAULT_GENERATION_CONFIG = {
  temperature: 0.2,
  maxOutputTokens: 2048,
  topP: 0.95,
};

export const SERVER_CONFIG = {
  port: parseInt(process.env.PORT || '3000', 10),
  host: process.env.HOST || '0.0.0.0',
  nodeEnv: process.env.NODE_ENV || 'development',
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  appUrl: process.env.APP_URL || 'http://localhost:3000',
  supabaseUrl: process.env.SUPABASE_URL || '',
  supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY || '',
};

/**
 * Validates essential environment variables on server boot.
 * Fails fast with a single descriptive error if a required variable is missing or malformed.
 */
export function validateEnvironment(options: { failFast?: boolean } = { failFast: false }): {
  isValid: boolean;
  missingVars: string[];
  warnings: string[];
} {
  const missingVars: string[] = [];
  const warnings: string[] = [];

  const rawKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!rawKey || rawKey === 'MY_GEMINI_API_KEY') {
    missingVars.push('GEMINI_API_KEY');
  }

  if (missingVars.length > 0) {
    const errorMsg = `[Configuration Error] Missing or unconfigured required environment variable(s): ${missingVars.join(', ')}. Please set valid values in your .env file or environment before launching the server.`;
    if (options.failFast) {
      console.error(errorMsg);
      throw new Error(errorMsg);
    } else {
      console.warn(errorMsg);
      warnings.push(errorMsg);
    }
  }

  return {
    isValid: missingVars.length === 0,
    missingVars,
    warnings,
  };
}
