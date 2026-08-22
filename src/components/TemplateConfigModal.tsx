import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { PromptTemplate } from '../types';
import { X, Sparkles, Copy, Check, Sliders, ArrowRight, BookOpen } from 'lucide-react';
import { useApp } from '../context/AppContext';

interface TemplateConfigModalProps {
  template: PromptTemplate | null;
  isOpen: boolean;
  onClose: () => void;
}

export const TemplateConfigModal: React.FC<TemplateConfigModalProps> = ({
  template,
  isOpen,
  onClose,
}) => {
  const { openOptimizerWithText, showToast } = useApp();
  const [variableValues, setVariableValues] = useState<Record<string, string>>({});
  const [copied, setCopied] = useState(false);

  // Extract variables dynamically from prompt template if not specified in variables array
  const detectedVariables = React.useMemo(() => {
    if (!template) return [];
    if (template.variables && template.variables.length > 0) {
      return template.variables;
    }
    const matches = template.prompt.match(/\[([^\]]+)\]/g);
    if (!matches) return [];
    return Array.from(new Set(matches.map((m) => m.replace(/[\[\]]/g, ''))));
  }, [template]);

  // Initialize values
  useEffect(() => {
    if (template) {
      const initial: Record<string, string> = {};
      detectedVariables.forEach((v) => {
        initial[v] = '';
      });
      setVariableValues(initial);
      setCopied(false);
    }
  }, [template, detectedVariables]);

  // Assemble the customized prompt with filled variables (placed before early return to obey Rules of Hooks)
  const assembledPrompt = React.useMemo(() => {
    if (!template) return '';
    let result = template.prompt;
    Object.entries(variableValues).forEach(([key, val]) => {
      const valStr = String(val || '').trim();
      const regex = new RegExp(`\\[${key}\\]`, 'g');
      result = result.replace(regex, valStr || `[${key}]`);
    });
    return result;
  }, [template?.prompt, variableValues]);

  if (!isOpen || !template) return null;

  const handleCopy = () => {
    navigator.clipboard.writeText(assembledPrompt);
    setCopied(true);
    showToast('Configured template copied to clipboard! 📋');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSendToOptimizer = () => {
    openOptimizerWithText(assembledPrompt, template.category, template.recommendedModel);
    onClose();
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 15 }}
          className="bg-[#18181A] border border-white/10 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col shadow-2xl relative"
          role="dialog"
          aria-modal="true"
        >
          {/* Header */}
          <div className="px-6 py-4 bg-[#1C1B1D] border-b border-white/5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#3D2B1F] border border-[#5E4634] text-[#DEC1AF] flex items-center justify-center font-bold">
                <Sliders className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-white">Configure Variables</h3>
                <p className="text-xs text-[#D1C7BD] mt-0.5">{template.title}</p>
              </div>
            </div>

            <button
              onClick={onClose}
              aria-label="Close modal"
              className="text-[#D1C7BD] hover:text-white p-1.5 rounded-lg hover:bg-white/5 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Content Body */}
          <div className="p-6 overflow-y-auto space-y-5 flex-1">
            {detectedVariables.length > 0 ? (
              <div className="space-y-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#DEC1AF]">
                  Variables
                </h4>
                <div className="space-y-3">
                  {detectedVariables.map((v) => (
                    <div key={v} className="space-y-1.5">
                      <label className="text-xs font-semibold text-white font-mono flex items-center justify-between">
                        <span>{`[${v}]`}</span>
                      </label>
                      <input
                        type="text"
                        value={variableValues[v] || ''}
                        onChange={(e) =>
                          setVariableValues((prev) => ({ ...prev, [v]: e.target.value }))
                        }
                        placeholder={`Enter value for [${v}]...`}
                        className="w-full bg-[#131315] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-[#8A7D75] focus:outline-none focus:border-[#DEC1AF]"
                      />
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-xs text-[#8A7D75]">
                This template has no dynamic variable placeholders.
              </p>
            )}

            {/* Live Prompt Preview */}
            <div className="space-y-2 pt-2 border-t border-white/5">
              <span className="text-xs font-bold uppercase tracking-wider text-[#DEC1AF]">
                Prompt
              </span>
              <pre className="text-xs font-mono text-[#E5E1E4] whitespace-pre-wrap bg-[#131315] p-4 rounded-xl border border-white/5 leading-relaxed max-h-48 overflow-y-auto">
                {assembledPrompt}
              </pre>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="px-6 py-4 bg-[#1C1B1D] border-t border-white/5 flex items-center justify-between">
            <button
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#D1C7BD] hover:text-white bg-[#252427] rounded-xl border border-white/10 transition-colors cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>

            <div className="flex items-center gap-2.5">
              <button
                onClick={onClose}
                className="px-4 py-2 text-xs font-medium text-[#D1C7BD] hover:text-white bg-transparent cursor-pointer"
              >
                Cancel
              </button>

              <button
                onClick={handleSendToOptimizer}
                className="inline-flex items-center gap-2 bg-[#DEC1AF] hover:bg-[#ebd5c8] text-[#28180D] font-bold px-4 py-2 rounded-xl text-xs shadow-md transition-all cursor-pointer"
              >
                <span>Use</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
