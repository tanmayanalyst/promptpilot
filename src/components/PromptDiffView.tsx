import React, { useState } from 'react';
import { Columns, Eye, Sparkles, Check, ArrowRight } from 'lucide-react';

interface PromptDiffViewProps {
  originalPrompt: string;
  optimizedPrompt: string;
  originalTokens?: number;
  optimizedTokens?: number;
  originalScore?: number;
  enhancedScore?: number;
}

export const PromptDiffView: React.FC<PromptDiffViewProps> = ({
  originalPrompt,
  optimizedPrompt,
  originalTokens = 12,
  optimizedTokens = 58,
  originalScore,
  enhancedScore,
}) => {
  const [viewMode, setViewMode] = useState<'split' | 'unified'>('split');

  // Simple token/word highlighter for structural comparison
  const highlightKeySections = (text: string) => {
    // Regex for markdown headers like ### TASK, Act as, etc.
    const parts = text.split(/(###\s+[A-Z\s]+|Role:|Objective:|Constraint[s]?:|Guidelines:|Format:|Act as [^.]*\.|Target Audience:)/gi);

    return parts.map((part, i) => {
      if (
        part.startsWith('###') ||
        part.toLowerCase().startsWith('role:') ||
        part.toLowerCase().startsWith('objective:') ||
        part.toLowerCase().startsWith('constraint') ||
        part.toLowerCase().startsWith('format:') ||
        part.toLowerCase().startsWith('act as')
      ) {
        return (
          <span
            key={i}
            className="bg-[#3D2B1F] text-[#DEC1AF] font-semibold px-1.5 py-0.5 rounded border border-[#5E4634]/60 inline-block my-0.5"
          >
            {part}
          </span>
        );
      }
      return <span key={i}>{part}</span>;
    });
  };

  return (
    <div className="bg-[#111115] border border-white/[0.08] rounded-2xl overflow-hidden shadow-xl">
      {/* Header Bar */}
      <div className="px-4 py-3 bg-[#0C0C0F] border-b border-white/[0.06] flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-xs font-semibold text-white">Diff</span>
          <span className="text-[11px] text-[#71717A] hidden sm:inline">• Structural comparisons</span>
        </div>

        {/* View Toggle */}
        <div className="flex items-center gap-1 bg-[#121215] p-0.5 rounded-lg border border-white/[0.06]">
          <button
            onClick={() => setViewMode('split')}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-all cursor-pointer ${
              viewMode === 'split'
                ? 'bg-[#1F1B17] text-[#DEC1AF] border border-[#DEC1AF]/40 shadow-xs'
                : 'text-[#71717A] hover:text-white'
            }`}
          >
            <Columns className="w-3.5 h-3.5" />
            <span>Split</span>
          </button>
          <button
            onClick={() => setViewMode('unified')}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-all cursor-pointer ${
              viewMode === 'unified'
                ? 'bg-[#1F1B17] text-[#DEC1AF] border border-[#DEC1AF]/40 shadow-xs'
                : 'text-[#71717A] hover:text-white'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Annotated</span>
          </button>
        </div>
      </div>

      {/* Content */}
      {viewMode === 'split' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-white/[0.06]">
          {/* Left: Original */}
          <div className="p-4 bg-[#09090B]">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-rose-400 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                Original
              </span>
              <span className="text-[10px] font-mono text-[#A1A1AA] bg-[#121215] px-2 py-0.5 rounded border border-white/[0.06]">
                ~{originalTokens} tokens
              </span>
            </div>
            <pre className="text-xs font-mono text-[#A1A1AA] whitespace-pre-wrap leading-relaxed select-text overflow-y-auto max-h-[400px]">
              {originalPrompt}
            </pre>
          </div>

          {/* Right: Optimized */}
          <div className="p-4 bg-[#09090B]">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-emerald-400 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                Optimized
              </span>
              <span className="text-[10px] font-mono text-emerald-400 bg-emerald-950/40 px-2 py-0.5 rounded border border-emerald-500/30">
                ~{optimizedTokens} tokens
              </span>
            </div>
            <div className="text-xs font-mono text-[#EDEDF0] whitespace-pre-wrap leading-relaxed select-text overflow-y-auto max-h-[400px]">
              {highlightKeySections(optimizedPrompt)}
            </div>
          </div>
        </div>
      ) : (
        <div className="p-5 space-y-4">
          <div className="bg-[#1C1B1D] p-4 rounded-xl border border-white/5">
            <div className="flex items-center justify-between text-xs text-[#D1C7BD] mb-2">
              <span className="font-semibold text-white">Structural Transformation Overlay</span>
              <span className="text-emerald-400 font-medium">Ready for production</span>
            </div>
            <div className="p-4 bg-[#141416] rounded-xl border border-white/10 text-xs text-[#E5E1E4] leading-relaxed whitespace-pre-wrap font-mono">
              {highlightKeySections(optimizedPrompt)}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
