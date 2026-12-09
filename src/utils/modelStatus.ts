import { ModelType, AppSettings } from '../types';

export interface ModelStatusInfo {
  model: ModelType;
  provider: 'google' | 'openai' | 'anthropic' | 'deepseek';
  providerName: string;
  isActive: boolean;
  statusLabel: string;
  statusIcon: string;
  selectOptionLabel: string;
}

export const ALL_MODELS: ModelType[] = [
  'Gemini 3.7 Flash',
  'Gemini 3.5 Flash Lite',
  'Gemini 3.1 Pro',
  'GPT-4o',
  'GPT-4',
  'Claude 3.5 Sonnet',
  'Claude 3 Opus',
  'DeepSeek-V3',
];

export function getModelProvider(model: ModelType): 'google' | 'openai' | 'anthropic' | 'deepseek' {
  if (model.startsWith('Gemini')) return 'google';
  if (model.startsWith('GPT')) return 'openai';
  if (model.startsWith('Claude')) return 'anthropic';
  if (model.startsWith('DeepSeek')) return 'deepseek';
  return 'google';
}

export function isModelKeyAvailable(
  model: ModelType,
  apiKeys?: AppSettings['apiKeys'],
  hasEnvGeminiKey: boolean = false
): boolean {
  const provider = getModelProvider(model);
  if (!apiKeys) {
    return provider === 'google' ? hasEnvGeminiKey : false;
  }

  switch (provider) {
    case 'google':
      return Boolean(apiKeys.google?.trim() || hasEnvGeminiKey);
    case 'openai':
      return Boolean(apiKeys.openai?.trim());
    case 'anthropic':
      return Boolean(apiKeys.anthropic?.trim());
    case 'deepseek':
      return Boolean(apiKeys.deepseek?.trim());
    default:
      return false;
  }
}

export function getModelStatus(
  model: ModelType,
  apiKeys?: AppSettings['apiKeys'],
  hasEnvGeminiKey: boolean = false
): ModelStatusInfo {
  const provider = getModelProvider(model);
  const isActive = isModelKeyAvailable(model, apiKeys, hasEnvGeminiKey);
  const statusIcon = isActive ? '🟢' : '🔴';
  const statusLabel = isActive ? 'Active' : 'Inactive';
  
  const providerNameMap: Record<string, string> = {
    google: 'Google Gemini',
    openai: 'OpenAI',
    anthropic: 'Anthropic',
    deepseek: 'DeepSeek',
  };

  return {
    model,
    provider,
    providerName: providerNameMap[provider] || provider,
    isActive,
    statusLabel,
    statusIcon,
    // Format: "🟢 Active • Gemini 3.7 Flash" or "🔴 Inactive • GPT-4o"
    selectOptionLabel: `${statusIcon} ${statusLabel} — ${model}`,
  };
}
