import React, { useMemo } from 'react';
import { Sparkles, Hash, FileText, Variable, PlusCircle } from 'lucide-react';

interface RichPromptEditorProps {
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  disabled?: boolean;
  minHeight?: string;
  ariaLabel?: string;
}

const SCAFFOLD_CHIPS = [
  { label: 'Role & Persona', template: 'Role: You are an expert ' },
  { label: 'Task Context', template: '\nContext: ' },
  { label: 'Constraints', template: '\nConstraints:\n- Must adhere to: \n- Do NOT: ' },
  { label: 'Output Schema', template: '\nOutput Format:\n```json\n{\n  \n}\n```' },
  { label: 'Variable {{input}}', template: '{{user_input}}' },
];

export const RichPromptEditor: React.FC<RichPromptEditorProps> = ({
  value,
  onChange,
  placeholder = 'Write your prompt. Use {{variable}} for dynamic fields.',
  disabled = false,
  minHeight = 'min-h-[160px]',
  ariaLabel = 'Prompt input editor',
}) => {
  // Extract {{variable}} instances
  const detectedVariables = useMemo(() => {
    const matches = value.match(/\{\{([a-zA-Z0-9_-]+)\}\}/g) || [];
    const unique = Array.from(new Set(matches.map((m) => m.replace(/[{}]/g, ''))));
    return unique;
  }, [value]);

  const wordCount = value.trim() ? value.trim().split(/\s+/).filter(Boolean).length : 0;
  const estimatedTokens = Math.max(0, Math.round(wordCount * 1.3));

  const handleInsertScaffold = (template: string) => {
    onChange(value ? `${value}${template}` : template);
  };

  return (
    <div className="space-y-2.5">
      {/* Quick Scaffold Chips Bar */}
      <div className="flex items-center justify-between gap-2 overflow-x-auto pb-0.5">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-[10px] uppercase font-semibold text-[#71717A] tracking-wider shrink-0 mr-0.5">
            Try:
          </span>
          {SCAFFOLD_CHIPS.map((chip, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => handleInsertScaffold(chip.template)}
              disabled={disabled}
              className="inline-flex items-center gap-1 text-[10px] font-medium text-[#DEC1AF] bg-[#15151A] hover:bg-[#1C1C22] border border-white/[0.06] hover:border-white/15 px-2 py-0.5 rounded-lg transition-all cursor-pointer disabled:opacity-50 focus-visible:ring-1 focus-visible:ring-[#DEC1AF] focus-visible:outline-none"
              aria-label={`Insert ${chip.label}`}
            >
              <PlusCircle className="w-2.5 h-2.5 opacity-70" />
              <span>{chip.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Editor Box */}
      <div className="relative rounded-2xl bg-[#0C0C0F] border border-white/[0.08] focus-within:border-[#DEC1AF]/60 focus-within:ring-1 focus-within:ring-[#DEC1AF]/20 transition-all overflow-hidden shadow-sm">
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          disabled={disabled}
          aria-label={ariaLabel}
          className={`w-full bg-transparent text-xs font-mono text-[#EDEDF0] p-4 placeholder-[#52525B] focus:outline-none resize-y leading-relaxed ${minHeight}`}
        />

        {/* Footer Metrics & Detected Variables */}
        <div className="flex flex-wrap items-center justify-between px-3.5 py-2 bg-[#101014] border-t border-white/[0.06] gap-2 text-[11px] text-[#71717A]">
          {/* Detected variables */}
          <div className="flex items-center gap-1.5 flex-wrap">
            {detectedVariables.length > 0 ? (
              <>
                <Variable className="w-3 h-3 text-[#DEC1AF]" />
                <span className="text-[#A1A1AA] font-medium text-[10px]">Variables:</span>
                {detectedVariables.map((v) => (
                  <span
                    key={v}
                    className="text-[10px] font-mono text-[#DEC1AF] bg-[#2B231D] border border-[#4A3B31] px-1.5 py-0.2 rounded"
                  >
                    {`{{${v}}}`}
                  </span>
                ))}
              </>
            ) : (
              <span className="text-[10px] text-[#71717A]">Use <code className="text-[#DEC1AF] font-mono">{"{{variable}}"}</code> for dynamic fields</span>
            )}
          </div>

          {/* Counts */}
          <div className="flex items-center gap-2 font-mono text-[10px]">
            <span className="text-emerald-400 font-semibold">{estimatedTokens} tokens</span>
            <span className="text-[#3F3F46]">·</span>
            <span className="text-[#A1A1AA]">{wordCount} words</span>
          </div>
        </div>
      </div>
    </div>
  );
};
