import React from 'react';
import { ModelLogo } from './ModelLogo';

interface ModelLogoBadgeProps {
  modelName: string;
  className?: string;
  size?: number;
}

export const ModelLogoBadge: React.FC<ModelLogoBadgeProps> = ({ modelName, className = 'w-4 h-4', size }) => {
  const m = (modelName || '').toLowerCase();

  let provider = 'google';
  if (m.includes('gemini')) {
    provider = 'google';
  } else if (m.includes('gpt') || m.includes('o1') || m.includes('o3') || m.includes('openai')) {
    provider = 'openai';
  } else if (m.includes('claude') || m.includes('sonnet') || m.includes('opus') || m.includes('anthropic')) {
    provider = 'anthropic';
  } else if (m.includes('deepseek') || m.includes('r1')) {
    provider = 'deepseek';
  }

  return <ModelLogo provider={provider} className={className} size={size} />;
};
