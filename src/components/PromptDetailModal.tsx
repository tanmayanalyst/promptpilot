import React, { useState, useRef, useEffect } from 'react';
import { 
  X, 
  Copy, 
  Check, 
  Play, 
  Star, 
  Trash2, 
  RotateCw, 
  Sparkles,
  ArrowRight,
  RefreshCw,
  Columns,
  Layers,
  Sliders,
  Maximize2,
  Minimize2,
  Terminal,
  Cpu
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PromptLog, RunPromptResponse } from '../types';
import { VisualScoreBreakdown } from './VisualScoreBreakdown';
import { PromptDiffView } from './PromptDiffView';
import { MultiModelPlayground } from './MultiModelPlayground';
import { ConfirmModal } from './ConfirmModal';

export const PromptDetailModal: React.FC = () => {
  const { 
    selectedLog, 
    setSelectedLog, 
    toggleFavoriteLog, 
    deleteLog, 
    openOptimizerWithText, 
    settings,
    showToast 
  } = useApp();

  const [activeTab, setActiveTab] = useState<'overview' | 'diff' | 'benchmark'>('overview');
  const [copiedOriginal, setCopiedOriginal] = useState(false);
  const [copiedOptimized, setCopiedOptimized] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [testOutput, setTestOutput] = useState<RunPromptResponse | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isOutputExpanded, setIsOutputExpanded] = useState(false);
  const [outputCopied, setOutputCopied] = useState(false);

  const modalOutputRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (testOutput && modalOutputRef.current) {
      modalOutputRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [testOutput?.output, isRunning]);

  if (!selectedLog) return null;

  const handleCopy = (text: string, type: 'orig' | 'opt') => {
    navigator.clipboard.writeText(text);
    if (type === 'orig') {
      setCopiedOriginal(true);
      setTimeout(() => setCopiedOriginal(false), 2000);
    } else {
      setCopiedOptimized(true);
      setTimeout(() => setCopiedOptimized(false), 2000);
    }
    showToast('Prompt copied to clipboard! 📋');
  };

  const handleRunExecution = async () => {
    setIsRunning(true);
    try {
      const activeKey = (settings.apiKeys.google || '').trim();
      const res = await fetch('/api/run-prompt', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          ...(activeKey ? { 'x-gemini-api-key': activeKey } : {})
        },
        body: JSON.stringify({
          prompt: selectedLog.optimizedPrompt,
          model: selectedLog.model,
          temperature: settings.temperature || 0.7,
          apiKey: activeKey || undefined,
        }),
      });
      const data: RunPromptResponse = await res.json();
      if (!res.ok) {
        throw new Error((data as any).error || `Execution failed with status ${res.status}`);
      }
      setTestOutput(data);
      showToast('Live single-model test completed! ✅');
    } catch (e: any) {
      showToast('Execution error: ' + e.message);
    } finally {
      setIsRunning(false);
    }
  };

  const handleDeleteConfirm = () => {
    if (selectedLog) {
      deleteLog(selectedLog.id);
      setSelectedLog(null);
      setShowDeleteConfirm(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 lg:p-8 overflow-y-auto">
      <div className="bg-[#141416] border border-white/10 rounded-3xl w-full max-w-4xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        
        {/* Modal Header */}
        <div className="px-6 py-4 bg-[#18181A] border-b border-white/5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl border border-emerald-500/40 bg-emerald-950/40 text-emerald-400 font-bold flex items-center justify-center text-sm shadow-inner font-mono">
              {(Number(selectedLog.score || 9.0)).toFixed(1)}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs uppercase font-bold tracking-wider px-2.5 py-0.5 rounded-lg bg-[#252427] text-[#DEC1AF] border border-white/5">
                  {selectedLog.category}
                </span>
                <span className="text-xs font-semibold text-white">{selectedLog.model}</span>
                <span className="text-xs text-[#D1C7BD] hidden sm:inline">• {selectedLog.timestamp}</span>
              </div>
              <p className="text-[11px] text-[#D1C7BD] mt-0.5 font-mono">Record ID: {selectedLog.id}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => toggleFavoriteLog(selectedLog.id)}
              aria-label="Star prompt log"
              className={`p-2 rounded-xl border border-white/10 transition-colors cursor-pointer ${
                selectedLog.isFavorite ? 'text-amber-400 bg-amber-950/30' : 'text-[#D1C7BD] hover:text-white'
              }`}
            >
              <Star className={`w-4 h-4 ${selectedLog.isFavorite ? 'fill-amber-400' : ''}`} />
            </button>

            <button
              onClick={() => setShowDeleteConfirm(true)}
              aria-label="Delete prompt log"
              className="p-2 rounded-xl border border-white/10 text-[#D1C7BD] hover:text-rose-400 hover:bg-rose-950/30 transition-colors cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>

            <button
              onClick={() => setSelectedLog(null)}
              aria-label="Close modal"
              className="p-2 rounded-xl text-[#D1C7BD] hover:text-white hover:bg-white/5 transition-colors ml-1 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Navigation Tabs */}
        <div className="px-6 pt-3 bg-[#18181A] border-b border-white/5 flex items-center gap-2">
          <button
            onClick={() => setActiveTab('overview')}
            className={`px-3.5 py-1.5 rounded-t-xl text-xs font-semibold border-b-2 transition-all cursor-pointer ${
              activeTab === 'overview'
                ? 'border-[#DEC1AF] text-white bg-[#141416]'
                : 'border-transparent text-[#D1C7BD] hover:text-white'
            }`}
          >
            Overview
          </button>
          <button
            onClick={() => setActiveTab('diff')}
            className={`px-3.5 py-1.5 rounded-t-xl text-xs font-semibold border-b-2 transition-all cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'diff'
                ? 'border-[#DEC1AF] text-white bg-[#141416]'
                : 'border-transparent text-[#D1C7BD] hover:text-white'
            }`}
          >
            <Columns className="w-3.5 h-3.5" />
            <span>Diff</span>
          </button>
          <button
            onClick={() => setActiveTab('benchmark')}
            className={`px-3.5 py-1.5 rounded-t-xl text-xs font-semibold border-b-2 transition-all cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'benchmark'
                ? 'border-[#DEC1AF] text-white bg-[#141416]'
                : 'border-transparent text-[#D1C7BD] hover:text-white'
            }`}
          >
            <Layers className="w-3.5 h-3.5 text-purple-400" />
            <span>Sandbox</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 p-6 overflow-y-auto space-y-6">
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* Quality Score Breakdown Component */}
              <VisualScoreBreakdown
                originalScore={selectedLog.originalScore}
                enhancedScore={selectedLog.enhancedScore}
                score={selectedLog.score}
                rawStrengths={selectedLog.rawStrengths}
                rawWeaknesses={selectedLog.rawWeaknesses}
              />

              {/* Side by side prompt comparison */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Original */}
                <div className="bg-[#18181A] border border-white/5 rounded-2xl p-4 flex flex-col justify-between space-y-3 shadow-md">
                  <div className="flex items-center justify-between pb-2 border-b border-white/5">
                    <span className="text-xs font-semibold text-rose-300 uppercase tracking-wider">Original</span>
                    <span className="text-[11px] font-mono text-[#D1C7BD]">~{selectedLog.originalTokens} tokens</span>
                  </div>
                  <p className="text-xs text-[#E5E1E4] leading-relaxed flex-1 whitespace-pre-wrap font-mono bg-black/40 p-3.5 rounded-xl border border-white/5">
                    {selectedLog.originalPrompt}
                  </p>
                  <div className="pt-2 flex justify-end">
                    <button
                      onClick={() => handleCopy(selectedLog.originalPrompt, 'orig')}
                      className="text-xs text-[#D1C7BD] hover:text-white flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#252427] hover:bg-[#2E2D32] border border-white/10 transition-colors cursor-pointer"
                    >
                      {copiedOriginal ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedOriginal ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                </div>

                {/* Optimized */}
                <div className="bg-[#18181A] border border-[#5E4634]/50 rounded-2xl p-4 flex flex-col justify-between space-y-3 shadow-md">
                  <div className="flex items-center justify-between pb-2 border-b border-white/5">
                    <span className="text-xs font-semibold text-emerald-300 uppercase tracking-wider">Optimized</span>
                    <span className="text-[11px] font-mono text-emerald-300">~{selectedLog.optimizedTokens} tokens</span>
                  </div>
                  <p className="text-xs text-white leading-relaxed flex-1 whitespace-pre-wrap font-mono select-text bg-black/40 p-3.5 rounded-xl border border-emerald-500/20">
                    {selectedLog.optimizedPrompt}
                  </p>
                  <div className="pt-2 flex justify-end gap-2">
                    <button
                      onClick={() => handleCopy(selectedLog.optimizedPrompt, 'opt')}
                      className="text-xs font-semibold text-[#DEC1AF] hover:text-white flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#3D2B1F] hover:bg-[#5E4634] border border-[#5E4634] transition-colors cursor-pointer"
                    >
                      {copiedOptimized ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedOptimized ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Rationale & Techniques */}
              <div className="bg-[#18181A] border border-white/5 rounded-2xl p-5 space-y-3 shadow-md">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-[#DEC1AF]">Techniques Applied</h4>
                <p className="text-xs text-[#E5E1E4] leading-relaxed">
                  {selectedLog.rationale || 'Engineered using structured role framing, explicit formatting constraints, and domain-calibrated prompt anchoring.'}
                </p>

                {selectedLog.techniquesApplied && selectedLog.techniquesApplied.length > 0 && (
                  <div className="pt-2 flex flex-wrap gap-1.5">
                    {selectedLog.techniquesApplied.map((tech, i) => (
                      <span key={i} className="text-[11px] px-2.5 py-0.5 rounded-lg bg-[#252427] text-[#DEC1AF] border border-white/5">
                        ✓ {tech}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Live Single Execution Runner */}
              <div className="bg-[#18181A] border border-white/5 rounded-2xl p-5 space-y-3 shadow-md">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-white/5">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-[#3D2B1F]/60 border border-[#5E4634]/50 flex items-center justify-center text-[#DEC1AF] shrink-0">
                      <Terminal className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <span className="text-xs font-semibold text-white">Sandbox</span>
                      <span className="ml-2 text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-black/40 text-[#DEC1AF] border border-white/5 font-semibold">
                        {selectedLog.model || 'Gemini 3.7 Flash'}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    {testOutput && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            if (!testOutput.output) return;
                            navigator.clipboard.writeText(testOutput.output);
                            setOutputCopied(true);
                            showToast('Execution output copied! 📋');
                            setTimeout(() => setOutputCopied(false), 2000);
                          }}
                          className="text-xs font-medium text-[#DEC1AF] bg-[#252427] hover:bg-[#2E2D30] px-3 py-1.5 rounded-xl border border-white/10 transition-colors flex items-center gap-1.5 cursor-pointer"
                        >
                          {outputCopied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                          <span>{outputCopied ? 'Copied' : 'Copy'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setIsOutputExpanded(!isOutputExpanded)}
                          className="text-xs font-medium text-[#D1C7BD] hover:text-white bg-[#252427] hover:bg-[#2E2D30] px-3 py-1.5 rounded-xl border border-white/10 transition-colors flex items-center gap-1.5 cursor-pointer"
                        >
                          {isOutputExpanded ? (
                            <>
                              <Minimize2 className="w-3.5 h-3.5" />
                              <span>Collapse</span>
                            </>
                          ) : (
                            <>
                              <Maximize2 className="w-3.5 h-3.5" />
                              <span>Expand</span>
                            </>
                          )}
                        </button>
                      </>
                    )}

                    <button
                      onClick={() => {
                        setSelectedLog(null);
                        openOptimizerWithText(selectedLog.originalPrompt, selectedLog.category, selectedLog.model);
                      }}
                      className="text-xs font-medium text-[#D1C7BD] hover:text-[#DEC1AF] px-3 py-1.5 rounded-xl border border-white/10 hover:bg-[#252427] transition-colors flex items-center gap-1.5 cursor-pointer"
                    >
                      <RotateCw className="w-3.5 h-3.5" />
                      <span>Re-Tune</span>
                    </button>

                    <button
                      disabled={isRunning}
                      onClick={handleRunExecution}
                      className="text-xs font-semibold text-[#DEC1AF] bg-[#3D2B1F] hover:bg-[#5E4634] px-4 py-1.5 rounded-xl border border-[#5E4634] transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      {isRunning ? (
                        <>
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          <span>Running...</span>
                        </>
                      ) : (
                        <>
                          <Play className="w-3.5 h-3.5 fill-[#DEC1AF]" />
                          <span>{testOutput ? 'Run Again' : 'Run'}</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {isRunning && (
                  <div className="bg-[#0E0E10] border border-white/5 rounded-xl p-4 space-y-2 animate-pulse">
                    <div className="flex items-center gap-2 text-xs text-[#DEC1AF]">
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Executing prompt on Gemini live server...</span>
                    </div>
                    <div className="h-2.5 bg-white/5 rounded w-3/4" />
                    <div className="h-2.5 bg-white/5 rounded w-1/2" />
                  </div>
                )}

                {testOutput && !isRunning && (
                  <div ref={modalOutputRef} className="pt-2 border-t border-white/5 space-y-2 scroll-mt-6">
                    <div className="flex justify-between text-[11px] text-[#D1C7BD] font-mono bg-[#0E0E10]/60 px-3 py-1.5 rounded-xl border border-white/5">
                      <span className="flex items-center gap-1.5">
                        <Cpu className="w-3.5 h-3.5 text-[#DEC1AF]" />
                        <span>Model: <strong className="text-white">{testOutput.modelUsed || testOutput.model || selectedLog.model || 'Gemini 3.7 Flash'}</strong></span>
                      </span>
                      <span>Latency: <strong className="text-white">{testOutput.latencyMs}ms</strong> • ~<strong className="text-white">{testOutput.tokensUsed}</strong> tokens</span>
                    </div>
                    <div
                      tabIndex={0}
                      className={`bg-[#0E0E10] border border-white/10 rounded-xl p-4 text-xs sm:text-sm text-[#E5E1E4] font-sans whitespace-pre-wrap leading-relaxed select-text shadow-inner sandbox-output-scroll focus:outline-none focus:border-[#DEC1AF]/40 transition-all ${
                        isOutputExpanded ? 'max-h-none' : 'max-h-[420px] min-h-[120px] overflow-y-auto overscroll-contain'
                      }`}
                    >
                      {testOutput.output}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'diff' && (
            <PromptDiffView
              originalPrompt={selectedLog.originalPrompt}
              optimizedPrompt={selectedLog.optimizedPrompt}
              originalTokens={selectedLog.originalTokens}
              optimizedTokens={selectedLog.optimizedTokens}
            />
          )}

          {activeTab === 'benchmark' && (
            <MultiModelPlayground
              prompt={selectedLog.optimizedPrompt}
            />
          )}
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={showDeleteConfirm}
        title="Delete Prompt Record"
        message="Are you sure you want to permanently delete this optimization run from your history?"
        confirmLabel="Delete Record"
        onConfirm={handleDeleteConfirm}
        onCancel={() => setShowDeleteConfirm(false)}
      />
    </div>
  );
};
