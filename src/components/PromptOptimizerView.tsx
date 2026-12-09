import React, { useState, useEffect, useRef } from 'react';
import { 
  Sparkles, 
  Check, 
  Copy, 
  Play, 
  BookmarkPlus, 
  RefreshCw, 
  AlertCircle, 
  Layers, 
  Columns, 
  Zap, 
  ArrowRight, 
  FileText, 
  RotateCcw, 
  Lightbulb, 
  Maximize2, 
  Minimize2, 
  Terminal, 
  Code,
  ShieldCheck,
  Brain,
  Sliders,
  DollarSign,
  FileCode,
  Cpu
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CategoryType, ModelType, OptimizationGoal, OptimizePromptResponse, RunPromptResponse } from '../types';
import { VisualScoreBreakdown } from './VisualScoreBreakdown';
import { PromptDiffView } from './PromptDiffView';
import { MultiModelPlayground } from './MultiModelPlayground';
import { ALL_MODELS, getModelStatus } from '../utils/modelStatus';
import { ModelLogoBadge } from './ModelLogoBadge';
import { checkPromptClarity } from '../utils/promptClarity';
import { RichPromptEditor } from './RichPromptEditor';
import { CodeExportModal } from './CodeExportModal';
import { SchemaBuilderModal } from './SchemaBuilderModal';
import { AssertionSuiteView } from './AssertionSuiteView';
import { OptimizationMode } from '../server/services/promptOptimizationService';

const SAMPLE_PROMPTS = [
  {
    label: 'Code Refactor',
    category: 'Coding' as CategoryType,
    model: 'Gemini 3.7 Flash' as ModelType,
    prompt: 'Write a python script to scrape product data from an ecommerce store and export to CSV with rate limiting, error retries, and headers.'
  },
  {
    label: 'Marketing Strategy',
    category: 'Marketing' as CategoryType,
    model: 'GPT-4o' as ModelType,
    prompt: 'Create a multi-channel launch campaign for a B2B SaaS analytics tool targeting VP of Engineering, with email sequences and ad copy.'
  },
  {
    label: 'Data Analysis',
    category: 'Data' as CategoryType,
    model: 'Claude 3.5 Sonnet' as ModelType,
    prompt: 'Analyze user churn cohort data from monthly subscription metrics and provide SQL queries to identify early risk churn factors.'
  },
  {
    label: 'System Architecture',
    category: 'Reasoning' as CategoryType,
    model: 'DeepSeek-V3' as ModelType,
    prompt: 'Design an event-driven microservices architecture for real-time payment processing handling 10,000 transactions per second with idempotency.'
  }
];

export const PromptOptimizerView: React.FC = () => {
  const { 
    optimizerInitialPrompt, 
    optimizerInitialCategory,
    optimizerInitialModel,
    setOptimizerInitialPrompt,
    settings,
    envKeyInfo,
    addLog,
    addTemplate,
    saveDraft,
    showToast 
  } = useApp();

  const [promptInput, setPromptInput] = useState('');
  const [category, setCategory] = useState<CategoryType>('Coding');
  const [targetModel, setTargetModel] = useState<ModelType>('Gemini 3.7 Flash');
  const [goal, setGoal] = useState<OptimizationGoal>('Max Quality');
  const [mode, setMode] = useState<OptimizationMode>('standard');
  const [customInstructions, setCustomInstructions] = useState('');
  
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [optimizationError, setOptimizationError] = useState<string | null>(null);
  const [optimizationResult, setOptimizationResult] = useState<OptimizePromptResponse | null>(null);
  const [copied, setCopied] = useState(false);

  // Active view tabs within the results section
  const [activeOutputTab, setActiveOutputTab] = useState<'prompt' | 'diff' | 'benchmark' | 'assertions'>('prompt');

  // Modals state
  const [showExportModal, setShowExportModal] = useState(false);
  const [showSchemaModal, setShowSchemaModal] = useState(false);

  // Live test runner state
  const [isRunningTest, setIsRunningTest] = useState(false);
  const [testError, setTestError] = useState<string | null>(null);
  const [testResult, setTestResult] = useState<RunPromptResponse | null>(null);
  const [isOutputExpanded, setIsOutputExpanded] = useState(false);
  const [testCopied, setTestCopied] = useState(false);

  // Auto-scroll refs
  const sandboxOutputRef = useRef<HTMLDivElement>(null);
  const optimizationResultsRef = useRef<HTMLDivElement>(null);

  // Automatically smooth scroll down to results when optimization completes or output streams
  useEffect(() => {
    if (optimizationResult && optimizationResultsRef.current && !isOptimizing) {
      optimizationResultsRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [Boolean(optimizationResult), isOptimizing]);

  // Automatically smooth scroll to top of sandbox output when execution finishes
  useEffect(() => {
    if (testResult && !isRunningTest && sandboxOutputRef.current) {
      sandboxOutputRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [Boolean(testResult), isRunningTest]);

  // Handle initialization from context (when navigated with initial prompt)
  useEffect(() => {
    if (optimizerInitialPrompt !== undefined && optimizerInitialPrompt !== '') {
      setPromptInput(optimizerInitialPrompt);
    }
    if (optimizerInitialCategory) {
      setCategory(optimizerInitialCategory);
    }
    if (optimizerInitialModel) {
      setTargetModel(optimizerInitialModel);
    } else if (!targetModel) {
      setTargetModel(settings.defaultModel || 'Gemini 3.7 Flash');
    }
    setOptimizationError(null);
    setTestError(null);
  }, [optimizerInitialPrompt, optimizerInitialCategory, optimizerInitialModel]);

  const targetStatus = getModelStatus(targetModel, settings.apiKeys, envKeyInfo.hasGeminiKey);
  const isTargetModelActive = targetStatus.isActive;
  const liveClarity = checkPromptClarity(promptInput);

  const handleOptimize = async () => {
    if (!promptInput.trim()) {
      showToast('Please enter a prompt to optimize');
      return;
    }

    const currentStatus = getModelStatus(targetModel, settings.apiKeys, envKeyInfo.hasGeminiKey);
    if (!currentStatus.isActive) {
      const errMsg = `Target architecture "${targetModel}" is inactive because the ${currentStatus.providerName} API key is not configured. Inactive models cannot be optimized. Please add your key in Settings or switch to an active model.`;
      setOptimizationError(errMsg);
      showToast(`Selected model is inactive! Please choose an active model. ❌`);
      return;
    }

    setIsOptimizing(true);
    setOptimizationError(null);
    setTestResult(null);
    setTestError(null);

    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (settings.apiKeys.google) headers['x-gemini-api-key'] = settings.apiKeys.google;
      if (settings.apiKeys.openai) headers['x-openai-api-key'] = settings.apiKeys.openai;
      if (settings.apiKeys.anthropic) headers['x-anthropic-api-key'] = settings.apiKeys.anthropic;
      if (settings.apiKeys.deepseek) headers['x-deepseek-api-key'] = settings.apiKeys.deepseek;
      if (settings.advancedRouting?.enableCostCapping) {
        headers['x-cost-ceiling'] = String(settings.advancedRouting.maxCostPerQuery || 1.0);
      }

      const response = await fetch('/api/optimize', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          prompt: promptInput,
          category,
          targetModel,
          goal,
          mode,
          customInstructions,
          apiKeys: settings.apiKeys,
          apiKey: (settings.apiKeys.google || '').trim() || undefined,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || `Optimization failed with status ${response.status}`);
      }

      setOptimizationResult(data);

      if (data.isUnclear) {
        showToast('⚠️ Input is not clear. Please enter a meaningful prompt.');
      } else {
        addLog({
          originalPrompt: promptInput,
          optimizedPrompt: data.optimizedPrompt,
          originalScore: data.originalScore,
          enhancedScore: data.enhancedScore,
          score: data.enhancedScore || data.score || 9.5,
          rawStrengths: data.rawStrengths,
          rawWeaknesses: data.rawWeaknesses,
          category: data.category,
          model: data.model,
          originalTokens: data.originalTokens,
          optimizedTokens: data.optimizedTokens,
          techniquesApplied: data.techniquesApplied,
          rationale: data.rationale,
          isFavorite: false,
        });

        showToast('Optimization complete & saved to history! 🚀');
      }
    } catch (err: any) {
      console.error('[Prompt Optimization Error]', err);
      setOptimizationError(err.message || 'Failed to optimize prompt.');
    } finally {
      setIsOptimizing(false);
    }
  };

  const handleRunTest = async () => {
    if (!optimizationResult) return;

    if (optimizationResult.isUnclear) {
      showToast('Cannot run execution test on unclear or meaningless input.');
      return;
    }

    const currentStatus = getModelStatus(targetModel, settings.apiKeys, envKeyInfo.hasGeminiKey);
    if (!currentStatus.isActive) {
      const errMsg = `Cannot execute live test on inactive model "${targetModel}". Please configure your ${currentStatus.providerName} API key in Settings.`;
      setTestError(errMsg);
      showToast(`Selected model is inactive! ❌`);
      return;
    }

    setIsRunningTest(true);
    setTestError(null);

    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (settings.apiKeys.google) headers['x-gemini-api-key'] = settings.apiKeys.google;
      if (settings.apiKeys.openai) headers['x-openai-api-key'] = settings.apiKeys.openai;
      if (settings.apiKeys.anthropic) headers['x-anthropic-api-key'] = settings.apiKeys.anthropic;
      if (settings.apiKeys.deepseek) headers['x-deepseek-api-key'] = settings.apiKeys.deepseek;

      const response = await fetch('/api/run-prompt', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          prompt: optimizationResult.optimizedPrompt,
          model: targetModel,
          temperature: settings.temperature || 0.7,
          maxOutputTokens: settings.maxTokens || 2048,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || `Execution failed with status ${response.status}`);
      }

      setTestResult(data);
      showToast('Live execution completed! ✅');
    } catch (err: any) {
      console.error('[Run Prompt Test Error]', err);
      setTestError(err.message || 'Execution failed.');
    } finally {
      setIsRunningTest(false);
    }
  };

  const handleCopyTestOutput = () => {
    if (!testResult?.output) return;
    navigator.clipboard.writeText(testResult.output);
    setTestCopied(true);
    showToast('Sandbox output copied to clipboard! 📋');
    setTimeout(() => setTestCopied(false), 2000);
  };

  const handleCopy = () => {
    if (!optimizationResult) return;
    navigator.clipboard.writeText(optimizationResult.optimizedPrompt);
    setCopied(true);
    showToast('Optimized prompt copied to clipboard! 📋');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSaveAsTemplate = () => {
    if (!optimizationResult) return;
    addTemplate({
      title: promptInput.slice(0, 40) + (promptInput.length > 40 ? '...' : ''),
      description: optimizationResult.rationale,
      category,
      recommendedModel: targetModel,
      score: optimizationResult.score,
      prompt: optimizationResult.optimizedPrompt,
      tags: [category, targetModel, mode],
      variables: ['Subject', 'Constraints'],
    });
  };

  const handleSaveAsDraft = () => {
    if (!promptInput.trim()) {
      showToast('Cannot save an empty prompt draft');
      return;
    }
    saveDraft({
      title: promptInput.slice(0, 35) + (promptInput.length > 35 ? '...' : ''),
      content: promptInput,
      category,
      targetModel,
      goal,
    });
    showToast('Saved to Drafts! 📝');
  };

  const handleClear = () => {
    setPromptInput('');
    setCustomInstructions('');
    setOptimizationResult(null);
    setTestResult(null);
    setOptimizationError(null);
    setTestError(null);
    setOptimizerInitialPrompt('');
    showToast('Optimizer cleared');
  };

  return (
    <div className="flex-1 h-full overflow-y-auto bg-[#09090B] text-[#EDEDF0] p-5 sm:p-8 lg:p-10 select-text transition-colors duration-200">
      <div className="max-w-5xl mx-auto space-y-7 animate-in fade-in duration-200">
        
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/[0.06] pb-5">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#2B231D] to-[#151210] border border-[#DEC1AF]/30 flex items-center justify-center text-[#DEC1AF] shadow-xs">
                <Sparkles className="w-4 h-4 text-[#DEC1AF]" />
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">Studio</h1>
                <p className="text-xs text-[#A1A1AA]">
                  Turn rough ideas into production-grade prompts.
                </p>
              </div>
            </div>
          </div>

          {/* Header Actions */}
          <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
            <button
              type="button"
              onClick={() => setShowSchemaModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#DEC1AF] bg-[#121215] hover:bg-[#18181D] border border-white/[0.08] hover:border-white/20 rounded-xl transition-all cursor-pointer shadow-xs"
            >
              <Code className="w-3.5 h-3.5 text-[#DEC1AF]" />
              <span>Schema</span>
            </button>

            {optimizationResult && (
              <button
                type="button"
                onClick={() => setShowExportModal(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-emerald-400 bg-emerald-950/40 hover:bg-emerald-900/40 border border-emerald-500/30 rounded-xl transition-all cursor-pointer shadow-xs"
              >
                <FileCode className="w-3.5 h-3.5" />
                <span>Export Code</span>
              </button>
            )}

            {promptInput && (
              <button
                id="btn-save-draft"
                type="button"
                onClick={handleSaveAsDraft}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#A1A1AA] hover:text-white bg-[#121215] hover:bg-[#18181D] border border-white/[0.08] hover:border-white/20 rounded-xl transition-all cursor-pointer shadow-xs"
              >
                <FileText className="w-3.5 h-3.5 text-[#DEC1AF]" />
                <span>Save Draft</span>
              </button>
            )}

            {(promptInput || optimizationResult) && (
              <button
                id="btn-reset-optimizer"
                type="button"
                onClick={handleClear}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#A1A1AA] hover:text-rose-300 bg-[#121215] hover:bg-rose-950/30 border border-white/[0.08] hover:border-rose-500/30 rounded-xl transition-all cursor-pointer shadow-xs"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>

        {/* Unified Prompt Studio Workspace */}
        <div className="bg-[#111115] border border-white/[0.08] rounded-2xl p-5 sm:p-6 shadow-xl space-y-5 relative">
          
          {/* Strategy Selector (Sleek Segmented Pill Bar) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between px-0.5">
              <span className="text-[11px] font-semibold text-[#A1A1AA] uppercase tracking-wider">
                Strategy
              </span>
              <span className="text-[10px] text-[#71717A] font-mono">
                5 modes
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 p-1 bg-[#0C0C0F] border border-white/[0.06] rounded-xl">
              {[
                { id: 'standard', label: 'Standard', desc: 'Role + context' },
                { id: 'reasoning', label: 'Reasoning', desc: 'Step-by-step' },
                { id: 'structured', label: 'JSON', desc: 'Schema-locked' },
                { id: 'few-shot', label: 'Few-Shot', desc: 'Examples' },
                { id: 'security', label: 'Security', desc: 'Injection safe' },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setMode(item.id as OptimizationMode)}
                  className={`px-3 py-2 rounded-lg text-left transition-all cursor-pointer ${
                    mode === item.id
                      ? 'bg-[#1F1B17] text-white border border-[#DEC1AF]/40 shadow-xs'
                      : 'text-[#71717A] hover:text-[#A1A1AA] hover:bg-white/[0.03]'
                  }`}
                >
                  <div className={`text-xs font-semibold ${mode === item.id ? 'text-[#DEC1AF]' : 'text-[#EDEDF0]'}`}>
                    {item.label}
                  </div>
                  <div className="text-[10px] text-[#71717A] truncate mt-0.5">{item.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Prompt Editor Area */}
          <div className="space-y-2 pt-1">
            <div className="flex items-center justify-between px-0.5">
              <label className="text-xs font-semibold text-white flex items-center gap-1.5">
                <span>Prompt</span>
              </label>
              <span className="text-[10px] font-mono text-[#DEC1AF] bg-[#2B231D] border border-[#4A3B31] px-2 py-0.5 rounded-md">
                Clarity
              </span>
            </div>

            <RichPromptEditor
              value={promptInput}
              onChange={setPromptInput}
              placeholder="Write your prompt. Use {{variable}} for dynamic fields."
              minHeight="min-h-[140px]"
              ariaLabel="Prompt input editor"
            />
          </div>

          {/* Quick Sample Presets (Floating Pills) */}
          {!promptInput && (
            <div className="pt-1 flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
              <span className="text-[11px] text-[#71717A] flex items-center gap-1 shrink-0 mr-1">
                <Lightbulb className="w-3.5 h-3.5 text-[#DEC1AF]" />
                <span>Try:</span>
              </span>
              {SAMPLE_PROMPTS.map((sample, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setPromptInput(sample.prompt);
                    setCategory(sample.category);
                    setTargetModel(sample.model);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-[#0C0C0F] hover:bg-[#18181D] text-[#A1A1AA] hover:text-white border border-white/[0.06] hover:border-white/15 text-[11px] transition-all shrink-0 cursor-pointer"
                >
                  {sample.label}
                </button>
              ))}
            </div>
          )}

          {/* Live Unclear Warning */}
          {promptInput.trim().length >= 4 && !liveClarity.isClear && (
            <div className="bg-amber-950/20 border border-amber-500/25 rounded-xl p-3.5 flex items-start gap-2.5 text-xs text-amber-200 animate-in fade-in duration-200">
              <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <p className="font-semibold text-amber-300 text-xs">Too vague</p>
                <p className="text-amber-200/90 text-[11px] leading-relaxed">
                  {liveClarity.reason || 'Input appears to be random or meaningless text.'} {liveClarity.suggestion || 'Please provide a clear instruction.'}
                </p>
              </div>
            </div>
          )}

          {/* Bottom Controls & Launch Bar */}
          <div className="pt-3 border-t border-white/[0.06] grid grid-cols-1 sm:grid-cols-12 gap-3.5 items-end">
            
            {/* Category Dropdown */}
            <div className="sm:col-span-3 space-y-1">
              <label className="block text-[10px] font-semibold text-[#A1A1AA] uppercase tracking-wider">
                Category
              </label>
              <select
                id="select-opt-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as CategoryType)}
                className="w-full bg-[#0C0C0F] text-xs font-medium text-white px-3 py-2.5 rounded-xl border border-white/[0.08] focus:border-[#DEC1AF] focus:outline-none transition-colors cursor-pointer"
              >
                <option value="Coding">Coding</option>
                <option value="Reasoning">Reasoning</option>
                <option value="Creative">Writing</option>
                <option value="Marketing">Marketing</option>
                <option value="Data">Data</option>
                <option value="General">General</option>
              </select>
            </div>

            {/* Target Model Dropdown with Badges & Live Status */}
            <div className="sm:col-span-4 space-y-1">
              <div className="flex items-center justify-between">
                <label className="block text-[10px] font-semibold text-[#A1A1AA] uppercase tracking-wider">
                  Model
                </label>
                <span className={`text-[10px] font-medium flex items-center gap-1 ${
                  isTargetModelActive ? 'text-emerald-400' : 'text-rose-400'
                }`}>
                  <span>{targetStatus.statusIcon}</span>
                  <span>{isTargetModelActive ? 'Active' : 'No Key'}</span>
                </span>
              </div>
              <div className="relative flex items-center">
                <div className="absolute left-3 pointer-events-none">
                  <ModelLogoBadge modelName={targetModel} className="w-3.5 h-3.5" />
                </div>
                <select
                  id="select-opt-model"
                  value={targetModel}
                  onChange={(e) => setTargetModel(e.target.value as ModelType)}
                  className={`w-full bg-[#0C0C0F] text-xs font-medium text-white pl-8 pr-3 py-2.5 rounded-xl border transition-colors cursor-pointer ${
                    !isTargetModelActive
                      ? 'border-rose-500/40 focus:border-rose-400'
                      : 'border-white/[0.08] focus:border-[#DEC1AF]'
                  }`}
                >
                  <optgroup label="🟢 Active Models">
                    {ALL_MODELS.filter((m) => getModelStatus(m, settings.apiKeys, envKeyInfo.hasGeminiKey).isActive).map((m) => {
                      const status = getModelStatus(m, settings.apiKeys, envKeyInfo.hasGeminiKey);
                      return (
                        <option key={m} value={m}>
                          {status.selectOptionLabel}
                        </option>
                      );
                    })}
                  </optgroup>
                  <optgroup label="🔴 Inactive Models (Key Needed)">
                    {ALL_MODELS.filter((m) => !getModelStatus(m, settings.apiKeys, envKeyInfo.hasGeminiKey).isActive).map((m) => {
                      const status = getModelStatus(m, settings.apiKeys, envKeyInfo.hasGeminiKey);
                      return (
                        <option key={m} value={m}>
                          {status.selectOptionLabel}
                        </option>
                      );
                    })}
                  </optgroup>
                </select>
              </div>
            </div>

            {/* Goal Dropdown */}
            <div className="sm:col-span-2 space-y-1">
              <label className="block text-[10px] font-semibold text-[#A1A1AA] uppercase tracking-wider">
                Goal
              </label>
              <select
                id="select-opt-goal"
                value={goal}
                onChange={(e) => setGoal(e.target.value as OptimizationGoal)}
                className="w-full bg-[#0C0C0F] text-xs font-medium text-white px-3 py-2.5 rounded-xl border border-white/[0.08] focus:border-[#DEC1AF] focus:outline-none transition-colors cursor-pointer"
              >
                <option value="Max Quality">Max Quality</option>
                <option value="Cost & Speed">Speed</option>
                <option value="Balanced">Robustness</option>
                <option value="Reasoning">Schema Strict</option>
              </select>
            </div>

            {/* Launch Button */}
            <div className="sm:col-span-3">
              <button
                id="btn-optimize-prompt"
                type="button"
                onClick={handleOptimize}
                disabled={isOptimizing || !promptInput.trim()}
                className="w-full inline-flex items-center justify-center gap-2 bg-gradient-to-r from-[#DEC1AF] to-[#ebd5c8] hover:from-[#e5cca4] hover:to-[#dfc399] active:scale-[0.99] text-[#1E140C] font-bold px-5 py-2.5 rounded-xl text-xs shadow-md hover:shadow-lg transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed focus-visible:ring-2 focus-visible:ring-[#DEC1AF]"
              >
                {isOptimizing ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#1E140C]" />
                    <span>Optimizing...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5 text-[#1E140C]" />
                    <span>Optimize</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Optimization Error Alert */}
        {optimizationError && (
          <div className="bg-rose-950/40 border border-rose-500/30 rounded-2xl p-4 flex items-start gap-3 text-xs text-rose-200 animate-in fade-in duration-200">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-semibold text-rose-300">Optimization Error</p>
              <p className="leading-relaxed">{optimizationError}</p>
            </div>
          </div>
        )}

        {/* Offline / Local Mode Banner — shown when Gemini was unavailable and the built-in local optimizer produced the result */}
        {optimizationResult && optimizationResult.engine === 'local-offline' && (
          <div className="bg-amber-950/40 border border-amber-500/30 rounded-2xl p-4 flex items-start gap-3 text-xs text-amber-200 animate-in fade-in duration-200">
            <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-semibold text-amber-300">Offline / Local mode — Gemini unavailable (billing not enabled)</p>
              <p className="leading-relaxed">
                This result was produced by PromptPilot&apos;s built-in rule-based optimizer, not by Gemini. The Google Cloud project behind the server key has no billing and the Gemini free tier is not available for it. To restore live Gemini, enable billing at aistudio.google.com/billing or paste a working key in Settings.
              </p>
            </div>
          </div>
        )}

        {/* Results Area */}
        {optimizationResult && (
          <div ref={optimizationResultsRef} className="space-y-6 animate-in fade-in slide-in-from-bottom-3 duration-300 scroll-mt-6">
            
            {/* Visual Architectural Score Breakdown */}
            <VisualScoreBreakdown
              originalScore={optimizationResult.originalScore}
              enhancedScore={optimizationResult.enhancedScore || optimizationResult.score}
              score={optimizationResult.score}
              rawStrengths={optimizationResult.rawStrengths}
              rawWeaknesses={optimizationResult.rawWeaknesses}
            />

            {/* Results Navigation Tabs */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/[0.06] pb-3">
              <div className="flex items-center gap-1.5 p-1 bg-[#0C0C0F] border border-white/[0.06] rounded-xl flex-wrap">
                <button
                  type="button"
                  onClick={() => setActiveOutputTab('prompt')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    activeOutputTab === 'prompt'
                      ? 'bg-[#1F1B17] text-[#DEC1AF] border border-[#DEC1AF]/40 shadow-xs'
                      : 'text-[#71717A] hover:text-[#EDEDF0]'
                  }`}
                >
                  Prompt
                </button>
                <button
                  type="button"
                  onClick={() => setActiveOutputTab('diff')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
                    activeOutputTab === 'diff'
                      ? 'bg-[#1F1B17] text-[#DEC1AF] border border-[#DEC1AF]/40 shadow-xs'
                      : 'text-[#71717A] hover:text-[#EDEDF0]'
                  }`}
                >
                  <Columns className="w-3.5 h-3.5" />
                  <span>Diff</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveOutputTab('benchmark')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
                    activeOutputTab === 'benchmark'
                      ? 'bg-[#1F1B17] text-[#DEC1AF] border border-[#DEC1AF]/40 shadow-xs'
                      : 'text-[#71717A] hover:text-[#EDEDF0]'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5 text-purple-400" />
                  <span>Sandbox</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveOutputTab('assertions')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
                    activeOutputTab === 'assertions'
                      ? 'bg-[#1F1B17] text-[#DEC1AF] border border-[#DEC1AF]/40 shadow-xs'
                      : 'text-[#71717A] hover:text-[#EDEDF0]'
                  }`}
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Assertions</span>
                </button>
              </div>

              <div className="flex items-center gap-2 self-start sm:self-auto">
                <button
                  type="button"
                  onClick={() => setShowSchemaModal(true)}
                  className="inline-flex items-center gap-1.5 text-xs text-[#DEC1AF] bg-[#121215] hover:bg-[#18181D] px-3 py-1.5 rounded-xl border border-white/[0.08] transition-colors cursor-pointer shadow-xs"
                >
                  <Code className="w-3.5 h-3.5" />
                  <span>Schema</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowExportModal(true)}
                  className="inline-flex items-center gap-1.5 text-xs text-[#DEC1AF] bg-[#121215] hover:bg-[#18181D] px-3 py-1.5 rounded-xl border border-white/[0.08] transition-colors cursor-pointer shadow-xs"
                >
                  <FileCode className="w-3.5 h-3.5" />
                  <span>Export Code</span>
                </button>

                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 text-xs text-[#DEC1AF] bg-[#121215] hover:bg-[#18181D] px-3 py-1.5 rounded-xl border border-white/[0.08] transition-colors cursor-pointer shadow-xs"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Copied' : 'Copy'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleSaveAsTemplate}
                  className="inline-flex items-center gap-1.5 text-xs text-white bg-[#121215] hover:bg-[#18181D] px-3 py-1.5 rounded-xl border border-white/[0.08] transition-colors cursor-pointer shadow-xs"
                >
                  <BookmarkPlus className="w-3.5 h-3.5 text-[#DEC1AF]" />
                  <span>Save Template</span>
                </button>
              </div>
            </div>

            {/* Tab 1: Optimized Prompt View */}
            {activeOutputTab === 'prompt' && (
              <div className="space-y-5">
                <div
                  tabIndex={0}
                  role="region"
                  aria-label="Optimized master prompt content"
                  className="bg-[#0C0C0F] border border-white/[0.08] rounded-2xl p-5 text-xs sm:text-sm font-mono text-white whitespace-pre-wrap break-words leading-relaxed max-h-[480px] min-h-[140px] overflow-y-auto overscroll-contain select-text shadow-sm focus:outline-none focus:border-[#DEC1AF]/40"
                >
                  {optimizationResult.optimizedPrompt}
                </div>

                {/* Applied Techniques */}
                {optimizationResult.techniquesApplied && optimizationResult.techniquesApplied.length > 0 && (
                  <div className="space-y-2">
                    <div className="text-[11px] font-semibold text-[#A1A1AA] uppercase tracking-wider">
                      Techniques Applied
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {optimizationResult.techniquesApplied.map((tech, i) => (
                        <span
                          key={i}
                          className="text-xs px-3 py-1 rounded-lg bg-[#121215] text-[#DEC1AF] border border-white/[0.06] font-medium"
                        >
                          ✓ {tech}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Single Execution Sandbox */}
                <div className="bg-[#111115] border border-white/[0.08] rounded-2xl p-5 space-y-4 shadow-md">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-white/[0.06]">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-xl bg-[#2B231D]/80 border border-[#4A3B31] flex items-center justify-center text-[#DEC1AF] shrink-0 shadow-xs">
                        <Terminal className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold text-white">Sandbox</span>
                          <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded-full bg-[#18181D] text-[#DEC1AF] border border-white/[0.08] font-semibold">
                            {targetModel || optimizationResult?.model || 'Gemini 3.7 Flash'}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#A1A1AA]">
                          Run the prompt live.
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-start sm:self-auto">
                      {testResult && (
                        <>
                          <button
                            type="button"
                            onClick={handleCopyTestOutput}
                            title="Copy output text"
                            className="inline-flex items-center gap-1.5 text-xs text-[#DEC1AF] bg-[#18181D] hover:bg-[#202026] px-3 py-1.5 rounded-xl border border-white/[0.08] transition-colors cursor-pointer"
                          >
                            {testCopied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                            <span>{testCopied ? 'Copied' : 'Copy'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setIsOutputExpanded(!isOutputExpanded)}
                            title={isOutputExpanded ? 'Collapse' : 'Expand'}
                            className="p-1.5 text-[#A1A1AA] hover:text-white bg-[#18181D] hover:bg-[#202026] rounded-xl border border-white/[0.08] transition-colors cursor-pointer"
                          >
                            {isOutputExpanded ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                          </button>
                        </>
                      )}

                      <button
                        id="btn-run-sandbox-test"
                        type="button"
                        onClick={handleRunTest}
                        disabled={isRunningTest || !isTargetModelActive}
                        className="inline-flex items-center gap-2 bg-[#DEC1AF] hover:bg-[#ebd5c8] active:bg-[#cbb09e] text-[#1E140C] font-semibold px-4 py-2 rounded-xl text-xs transition-all shadow-md cursor-pointer disabled:opacity-50"
                      >
                        {isRunningTest ? (
                          <>
                            <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#1E140C]" />
                            <span>Running...</span>
                          </>
                        ) : (
                          <>
                            <Play className="w-3.5 h-3.5 text-[#1E140C] fill-[#1E140C]" />
                            <span>Run</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Sandbox Output Area */}
                  {testResult && (
                    <div ref={sandboxOutputRef} className="space-y-2.5 animate-in fade-in duration-200 min-h-0 flex-shrink-0 scroll-mt-10">
                      <div className="flex items-center justify-between text-[11px] text-[#A1A1AA] font-mono px-1 flex-wrap gap-2">
                        <span className="flex items-center gap-1.5">
                          <Cpu className="w-3.5 h-3.5 text-[#DEC1AF]" />
                          <span>Model: <strong className="text-white font-medium">{testResult.modelUsed || testResult.model || targetModel || optimizationResult?.model || 'Gemini 3.7 Flash'}</strong></span>
                        </span>
                        <span>Latency: <strong className="text-emerald-400">{testResult.latencyMs || 0}ms</strong></span>
                        <span>Tokens: <strong className="text-emerald-400">~{testResult.tokensUsed || 0}</strong></span>
                        <span>Status: <strong className="text-emerald-400 uppercase">{testResult.status || 'SUCCESS'}</strong></span>
                      </div>
                      <div
                        tabIndex={0}
                        role="region"
                        aria-label="Sandbox model response output"
                        className={`w-full bg-[#0C0C0F] border border-white/[0.08] rounded-2xl p-5 font-mono text-xs sm:text-[13px] text-[#EDEDF0] whitespace-pre-wrap break-words leading-relaxed overflow-y-auto overscroll-contain shadow-inner transition-all select-text focus:outline-none focus:border-[#DEC1AF]/40 ${
                          isOutputExpanded ? 'max-h-[750px] min-h-[300px]' : 'max-h-[500px] min-h-[140px]'
                        }`}
                        style={{ wordBreak: 'break-word', overflowWrap: 'anywhere' }}
                      >
                        {testResult.output}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Tab 2: Diff View */}
            {activeOutputTab === 'diff' && (
              <PromptDiffView
                originalPrompt={promptInput}
                optimizedPrompt={optimizationResult.optimizedPrompt}
                originalTokens={optimizationResult.originalTokens}
                optimizedTokens={optimizationResult.optimizedTokens}
                originalScore={optimizationResult.originalScore}
                enhancedScore={optimizationResult.enhancedScore || optimizationResult.score}
              />
            )}

            {/* Tab 3: Multi-Model Benchmark */}
            {activeOutputTab === 'benchmark' && (
              <MultiModelPlayground
                prompt={optimizationResult.optimizedPrompt}
                activeModel={targetModel}
              />
            )}

            {/* Tab 4: Assertion Testing Suite */}
            {activeOutputTab === 'assertions' && (
              <AssertionSuiteView
                outputToTest={testResult?.output || optimizationResult.optimizedPrompt}
              />
            )}

          </div>
        )}

      </div>

      {/* Code Export Modal */}
      <CodeExportModal
        isOpen={showExportModal}
        onClose={() => setShowExportModal(false)}
        prompt={optimizationResult?.optimizedPrompt || promptInput}
        model={targetModel}
      />

      {/* Schema Builder Modal */}
      <SchemaBuilderModal
        isOpen={showSchemaModal}
        onClose={() => setShowSchemaModal(false)}
        onApplySchema={(schemaStr) => setPromptInput((prev) => `${prev}${schemaStr}`)}
      />
    </div>
  );
};
