import React from 'react';
import { 
  Sparkles, 
  CheckCircle2, 
  AlertTriangle, 
  TrendingUp, 
  ArrowRight,
  ShieldAlert,
  Check
} from 'lucide-react';

interface VisualScoreBreakdownProps {
  originalScore?: number;
  enhancedScore?: number;
  score?: number; // fallback alias for enhancedScore
  rawStrengths?: string[];
  rawWeaknesses?: string[];
  compact?: boolean;
}

export const VisualScoreBreakdown: React.FC<VisualScoreBreakdownProps> = ({
  originalScore = 4.0,
  enhancedScore,
  score,
  rawStrengths = [
    'Identifies core functional domain and primary objective',
    'Concise phrasing with direct keyword grounding'
  ],
  rawWeaknesses = [
    'Lacks deterministic output schema, boundary constraints, and type requirements',
    'High vulnerability to LLM hallucinations due to open-ended phrasing'
  ],
  compact = false,
}) => {
  const effectiveEnhancedScore = Number((enhancedScore ?? score ?? 9.5).toFixed(1));
  const effectiveOriginalScore = Number((originalScore ?? 4.0).toFixed(1));
  const scoreDelta = Number((effectiveEnhancedScore - effectiveOriginalScore).toFixed(1));
  const isUnclear = effectiveEnhancedScore === 0.0 || (effectiveOriginalScore <= 1.0 && effectiveEnhancedScore < 2.0);

  const getScoreColor = (val: number) => {
    if (val >= 9.0) return 'text-emerald-400 border-emerald-500/30 bg-emerald-950/40';
    if (val >= 7.0) return 'text-teal-400 border-teal-500/30 bg-teal-950/40';
    if (val >= 5.0) return 'text-amber-400 border-amber-500/30 bg-amber-950/40';
    return 'text-rose-400 border-rose-500/30 bg-rose-950/40';
  };

  const getProgressColor = (val: number) => {
    if (val >= 9.0) return 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.4)]';
    if (val >= 7.0) return 'bg-teal-400 shadow-[0_0_8px_rgba(45,212,191,0.4)]';
    if (val >= 5.0) return 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.4)]';
    return 'bg-rose-400 shadow-[0_0_8px_rgba(248,113,113,0.4)]';
  };

  if (compact) {
    return (
      <div className="bg-[#111115] border border-white/[0.08] rounded-2xl p-4 space-y-3 shadow-sm">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex flex-col">
              <span className="text-[10px] uppercase tracking-wider text-[#A1A1AA] font-medium">Before</span>
              <span className="text-sm font-bold text-rose-400 font-mono">{effectiveOriginalScore}/10</span>
            </div>
            <ArrowRight className="w-4 h-4 text-[#DEC1AF]" />
            <div className="flex flex-col">
              <span className="text-[10px] uppercase tracking-wider text-[#DEC1AF] font-medium">After</span>
              <span className="text-sm font-bold text-emerald-400 font-mono">{effectiveEnhancedScore}/10</span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 bg-[#2B231D] text-[#DEC1AF] border border-[#4A3B31] px-2.5 py-1 rounded-xl text-xs font-semibold">
            <TrendingUp className="w-3.5 h-3.5" />
            <span>+{scoreDelta}</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#111115] border border-white/[0.08] rounded-2xl p-5 sm:p-6 shadow-xl space-y-5">
      
      {/* Top Rating Comparison Section */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center pb-5 border-b border-white/[0.06]">
        
        {/* Original Raw Rating Box */}
        <div className="md:col-span-5 bg-[#0C0C0F] border border-white/[0.06] rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold tracking-wider uppercase text-[#A1A1AA]">
              Before
            </span>
            <span className="text-[10px] font-semibold text-rose-300 bg-rose-950/30 border border-rose-500/20 px-2 py-0.5 rounded-full">
              Draft
            </span>
          </div>

          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-white font-mono tracking-tight">
              {effectiveOriginalScore}
            </span>
            <span className="text-xs font-medium text-[#71717A]">/ 10</span>
          </div>

          <div className="w-full h-1.5 bg-white/[0.04] rounded-full overflow-hidden">
            <div 
              className={`h-full rounded-full transition-all duration-700 ${getProgressColor(effectiveOriginalScore)}`}
              style={{ width: `${Math.min(100, (effectiveOriginalScore / 10) * 100)}%` }}
            />
          </div>
        </div>

        {/* Delta Indicator */}
        <div className="md:col-span-2 flex flex-col items-center justify-center py-1">
          <div className="flex items-center gap-1.5 bg-[#2B231D] text-[#DEC1AF] border border-[#4A3B31] px-3 py-1.5 rounded-xl text-xs font-bold shadow-xs">
            <TrendingUp className="w-3.5 h-3.5 text-[#DEC1AF]" />
            <span>+{scoreDelta}</span>
          </div>
        </div>

        {/* Enhanced Rating Box */}
        <div className="md:col-span-5 bg-[#0C0C0F] border border-[#DEC1AF]/30 rounded-xl p-4 space-y-3 relative overflow-hidden">
          <div className="flex items-center justify-between relative z-10">
            <div className="flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#DEC1AF]" />
              <span className="text-[10px] font-semibold tracking-wider uppercase text-[#DEC1AF]">
                After
              </span>
            </div>
            <span className="text-[10px] font-semibold text-emerald-300 bg-emerald-950/40 border border-emerald-500/30 px-2 py-0.5 rounded-full">
              Optimized
            </span>
          </div>

          <div className="flex items-baseline gap-2 relative z-10">
            <span className="text-3xl font-extrabold text-emerald-400 font-mono tracking-tight">
              {effectiveEnhancedScore}
            </span>
            <span className="text-xs font-medium text-[#71717A]">/ 10</span>
          </div>

          <div className="w-full h-1.5 bg-white/[0.04] rounded-full overflow-hidden relative z-10">
            <div 
              className={`h-full rounded-full transition-all duration-700 ${getProgressColor(effectiveEnhancedScore)}`}
              style={{ width: `${Math.min(100, (effectiveEnhancedScore / 10) * 100)}%` }}
            />
          </div>
        </div>
      </div>

      {/* Raw Prompt Analysis: Strengths vs Gaps */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-white">
            Score
          </h4>
          <span className="text-[11px] text-[#A1A1AA]">
            Before → After
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          
          {/* Strengths */}
          <div className="bg-[#0C0C0F] border border-emerald-500/15 rounded-xl p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-emerald-400 font-semibold text-xs pb-2 border-b border-emerald-500/10">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>Strengths</span>
            </div>
            
            <ul className="space-y-2">
              {rawStrengths.map((point, index) => (
                <li key={index} className="flex items-start gap-2.5 text-xs text-[#EDEDF0] leading-relaxed">
                  <span className="w-3.5 h-3.5 rounded-full bg-emerald-950/50 border border-emerald-500/30 text-emerald-400 flex items-center justify-center shrink-0 mt-0.5 text-[9px] font-bold">
                    ✓
                  </span>
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Gaps */}
          <div className="bg-[#0C0C0F] border border-rose-500/15 rounded-xl p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-rose-400 font-semibold text-xs pb-2 border-b border-rose-500/10">
              <AlertTriangle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
              <span>Gaps</span>
            </div>

            <ul className="space-y-2">
              {rawWeaknesses.map((point, index) => (
                <li key={index} className="flex items-start gap-2.5 text-xs text-[#EDEDF0] leading-relaxed">
                  <span className="w-3.5 h-3.5 rounded-full bg-rose-950/50 border border-rose-500/30 text-rose-400 flex items-center justify-center shrink-0 mt-0.5 text-[9px] font-bold">
                    !
                  </span>
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>

        </div>
      </div>

    </div>
  );
};
