import React, { useState } from 'react';
import { Play, Zap, Clock, Coins, Check, RefreshCw, Layers, Copy, DollarSign, Activity } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ModelBenchmarkItem } from '../server/services/modelEvaluationService';

interface MultiModelPlaygroundProps {
  prompt: string;
  systemPrompt?: string;
  activeModel?: string;
}

export const MultiModelPlayground: React.FC<MultiModelPlaygroundProps> = ({
  prompt,
  systemPrompt,
}) => {
  const { settings, showToast } = useApp();
  const [isRunning, setIsRunning] = useState(false);
  const [results, setResults] = useState<ModelBenchmarkItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopyModelOutput = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    showToast('Model output copied! 📋');
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleRunComparison = async () => {
    if (!prompt.trim()) {
      showToast('Please enter a prompt to benchmark');
      return;
    }

    setIsRunning(true);
    setError(null);

    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (settings.apiKeys.google) {
        headers['x-gemini-api-key'] = settings.apiKeys.google;
      }
      if (settings.apiKeys.openai) headers['x-openai-api-key'] = settings.apiKeys.openai;
      if (settings.apiKeys.anthropic) headers['x-anthropic-api-key'] = settings.apiKeys.anthropic;
      if (settings.apiKeys.deepseek) headers['x-deepseek-api-key'] = settings.apiKeys.deepseek;

      const res = await fetch('/api/compare-models', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          prompt,
          systemPrompt,
          models: ['Gemini 3.7 Flash', 'Gemini 3.1 Pro', 'GPT-4o', 'Claude 3.5 Sonnet'],
        }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || 'Failed to benchmark across models');
      }

      const data = await res.json();
      setResults(data.results);
      showToast('Multi-model arena benchmark completed! 🚀');
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Benchmark execution failed.');
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <div className="bg-[#111115] border border-white/[0.08] rounded-2xl p-5 sm:p-6 shadow-xl space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/[0.06]">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-[#2B231D] border border-[#4A3B31] flex items-center justify-center text-[#DEC1AF] shadow-xs">
            <Layers className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-white tracking-tight">
              Arena
            </h3>
            <p className="text-xs text-[#A1A1AA]">
              Compare models side by side.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleRunComparison}
          disabled={isRunning || !prompt.trim()}
          className="inline-flex items-center gap-2 bg-[#DEC1AF] hover:bg-[#ebd5c8] active:bg-[#cbb09e] text-[#1E140C] font-semibold px-4 py-2 rounded-xl text-xs transition-all shadow-md cursor-pointer disabled:opacity-50"
        >
          {isRunning ? (
            <>
              <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#1E140C]" />
              <span>Running...</span>
            </>
          ) : (
            <>
              <Play className="w-3.5 h-3.5 fill-[#1E140C]" />
              <span>Run All</span>
            </>
          )}
        </button>
      </div>

      {error && (
        <div className="bg-rose-950/30 border border-rose-500/20 rounded-xl p-3.5 text-xs text-rose-300">
          {error}
        </div>
      )}

      {/* Grid of Results */}
      {results ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {results.map((item) => (
            <div
              key={item.id}
              className="bg-[#0C0C0F] border border-white/[0.06] hover:border-white/[0.12] rounded-xl p-4 flex flex-col justify-between space-y-3 shadow-sm transition-all"
            >
              {/* Model Header */}
              <div className="flex items-center justify-between border-b border-white/[0.06] pb-2.5">
                <div className="flex items-center gap-2">
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: item.color || '#DEC1AF' }}
                  />
                  <span className="text-xs font-semibold text-white">{item.name}</span>
                  <span className="text-[9px] uppercase font-mono px-1.5 py-0.5 rounded bg-[#18181D] text-[#DEC1AF] border border-white/[0.06]">
                    {item.badge}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => handleCopyModelOutput(item.id, item.output)}
                  className="p-1 text-[#71717A] hover:text-[#DEC1AF] rounded-lg transition-colors cursor-pointer"
                >
                  {copiedId === item.id ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>

              {/* Output Content */}
              <div className="flex-1 bg-[#09090B] p-3 rounded-lg border border-white/[0.04] text-xs font-mono text-[#EDEDF0] whitespace-pre-wrap leading-relaxed max-h-56 overflow-y-auto select-text">
                {item.output}
              </div>

              {/* Metrics Footer */}
              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-white/[0.06] text-[10px] font-mono text-[#71717A]">
                <div className="flex items-center gap-1">
                  <Clock className="w-3 h-3 text-[#DEC1AF]" />
                  <span>{item.latencyMs}ms</span>
                </div>
                <div className="flex items-center gap-1">
                  <Activity className="w-3 h-3 text-emerald-400" />
                  <span>{item.tokensPerSecond || 45} t/s</span>
                </div>
                <div className="flex items-center gap-1">
                  <DollarSign className="w-3 h-3 text-amber-400" />
                  <span>${item.estimatedCostUsd?.toFixed(5) || '0.00010'}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="p-10 text-center text-xs text-[#71717A] bg-[#0C0C0F] rounded-xl border border-white/[0.04] space-y-1.5">
          <Layers className="w-7 h-7 mx-auto text-[#DEC1AF]/40" />
          <p className="font-semibold text-white">Arena</p>
          <p className="max-w-md mx-auto text-[11px] text-[#71717A]">
            Compare models side by side.
          </p>
        </div>
      )}
    </div>
  );
};
