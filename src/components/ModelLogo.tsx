import React from 'react';

interface ModelLogoProps {
  provider: 'google' | 'openai' | 'anthropic' | 'deepseek' | string;
  className?: string;
  size?: number;
}

/**
 * High fidelity authentic vector logos for AI model providers:
 * - Google Gemini (Official multi-colored 4-point sparkle gradient)
 * - OpenAI (Official intricate spiral vortex geometry)
 * - Claude / Anthropic (Official starburst/coral asterisk glyph)
 * - DeepSeek (Official stylized leaping blue whale with eye)
 */
export const ModelLogo: React.FC<ModelLogoProps> = ({ provider, className = 'w-5 h-5', size }) => {
  const style = size ? { width: size, height: size } : undefined;
  const p = (provider || '').toLowerCase();

  if (p === 'google' || p.includes('gemini')) {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        style={style}
        aria-label="Google Gemini logo"
      >
        <defs>
          <linearGradient id="gemini-real-grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#4E82EE" />
            <stop offset="35%" stopColor="#9B72CB" />
            <stop offset="70%" stopColor="#D96570" />
            <stop offset="100%" stopColor="#F49B55" />
          </linearGradient>
        </defs>
        <path
          d="M12 2C12.5 7.5 16.5 11.5 22 12C16.5 12.5 12.5 16.5 12 22C11.5 16.5 7.5 12.5 2 12C7.5 11.5 11.5 7.5 12 2Z"
          fill="url(#gemini-real-grad)"
        />
      </svg>
    );
  }

  if (p === 'openai' || p.includes('gpt') || p.includes('o1') || p.includes('o3')) {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        style={style}
        aria-label="OpenAI logo"
      >
        <path
          d="M22.28 9.57a5.98 5.98 0 0 0-.52-4.93 6.05 6.05 0 0 0-6.52-2.87 6.01 6.01 0 0 0-4.7-2.37 6.05 6.05 0 0 0-5.74 4.14 5.98 5.98 0 0 0-4.04 2.93 6.05 6.05 0 0 0 .78 7.1 5.98 5.98 0 0 0 .52 4.93 6.05 6.05 0 0 0 6.52 2.87 6.01 6.01 0 0 0 4.7 2.37 6.05 6.05 0 0 0 5.74-4.14 5.98 5.98 0 0 0 4.04-2.93 6.05 6.05 0 0 0-.78-7.1zm-8.83 11.75a4.47 4.47 0 0 1-2.9-.84l.14-.08 4.8-2.77a.8.8 0 0 0 .4-.69v-6.78l2.03 1.17v5.62a4.47 4.47 0 0 1-4.47 4.37zm-8.15-4.1a4.47 4.47 0 0 1-.54-2.98l.14.08 4.8 2.77c.25.14.55.14.8 0l5.87-3.39v2.35l-4.87 2.81a4.47 4.47 0 0 1-6.2-1.64zm-1.88-8.9a4.47 4.47 0 0 1 2.36-2.14v5.71a.8.8 0 0 0 .4.69l5.87 3.39-2.03 1.17-4.87-2.81a4.47 4.47 0 0 1-1.73-6.01zm14.33 4.28l-5.87-3.39 2.03-1.17 4.87 2.81a4.47 4.47 0 0 1 1.73 6.01 4.47 4.47 0 0 1-2.36 2.14v-5.71a.8.8 0 0 0-.4-.69zm2.42-3.17l-.14-.08-4.8-2.77a.8.8 0 0 0-.8 0l-5.87 3.39v-2.35l4.87-2.81a4.47 4.47 0 0 1 6.74 4.62zm-9.74-2.61l2.03-1.17 4.87 2.81a4.47 4.47 0 0 1 .54 2.98l-.14-.08-4.8-2.77a.8.8 0 0 0-.8 0l-5.87 3.39v-2.35l4.17-2.81zm.57 4.69l2.76 1.6v3.19l-2.76-1.6v-3.19z"
          fill="#10A37F"
        />
      </svg>
    );
  }

  if (p === 'anthropic' || p.includes('claude')) {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        style={style}
        aria-label="Anthropic Claude logo"
      >
        <path
          d="M13.8 2.5h-3.6l.8 7-5.8-4.2-2.1 3 6.6 2.9-6.6 2.9 2.1 3 5.8-4.2-.8 7h3.6l-.8-7 5.8 4.2 2.1-3-6.6-2.9 6.6-2.9-2.1-3-5.8 4.2.8-7z"
          fill="#D97706"
        />
      </svg>
    );
  }

  if (p === 'deepseek') {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        style={style}
        aria-label="DeepSeek logo"
      >
        <path
          d="M21.5 10.8c-.8-1.6-2.3-2.8-4-3.3-1.7-.5-3.6-.3-5.2.5-1.6.8-2.9 2.1-3.8 3.7-.8 1.5-1.1 3.2-.9 4.9.2 1.4.9 2.7 1.9 3.7.8.8 1.8 1.4 2.9 1.7 1.1.3 2.3.3 3.4-.1.9-.3 1.7-.8 2.4-1.5.3-.3.4-.8.2-1.2-.2-.4-.6-.7-1.1-.7-1.4.1-2.8-.2-4-.9-.8-.5-1.5-1.2-2-2-.3-.5-.1-1.1.4-1.4.5-.3 1.1-.1 1.4.4.4.6.9 1.1 1.5 1.5 1 .6 2.2.8 3.3.6 1.4-.2 2.6-.9 3.5-1.9.9-1 1.4-2.3 1.5-3.6.1-.8-.1-1.6-.5-2.3-.3-.6-.8-1.1-1.4-1.5-.7-.4-1.5-.6-2.3-.6-1.1 0-2.2.4-3.1 1.1-1.2.9-2 2.2-2.3 3.7-.1.4-.4.7-.8.8-.4.1-.8 0-1.1-.3-.7-.7-1.1-1.6-1.2-2.6-.1-1.2.3-2.4 1-3.4.9-1.2 2.1-2.1 3.6-2.6 1.5-.5 3.1-.5 4.6-.1 1.8.5 3.4 1.7 4.3 3.3.3.5.1 1.1-.4 1.4-.5.3-1.1.1-1.4-.4z"
          fill="#0284C7"
        />
        <circle cx="16.5" cy="8.5" r="1.2" fill="#38BDF8" />
      </svg>
    );
  }

  return null;
};
