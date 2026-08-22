import React, { useState } from 'react';
import { 
  ShieldCheck, 
  Plus, 
  Play, 
  Trash2, 
  CheckCircle2, 
  XCircle, 
  AlertCircle, 
  Check, 
  RefreshCw,
  Sliders
} from 'lucide-react';
import { AssertionRule, AssertionEvaluationResponse, AssertionType } from '../server/services/assertionService';
import { useApp } from '../context/AppContext';

interface AssertionSuiteViewProps {
  outputToTest: string;
}

export const AssertionSuiteView: React.FC<AssertionSuiteViewProps> = ({ outputToTest }) => {
  const { showToast } = useApp();
  const [rules, setRules] = useState<AssertionRule[]>([
    {
      id: 'rule-1',
      type: 'contains_keyword',
      description: 'Must ground response with core topic',
      expectedValue: 'script',
      caseSensitive: false,
    },
    {
      id: 'rule-2',
      type: 'excludes_keyword',
      description: 'Must not hallucinate placeholder tokens',
      expectedValue: 'TODO',
      caseSensitive: false,
    },
    {
      id: 'rule-3',
      type: 'length_bounds',
      description: 'Must contain substantive output (> 50 chars)',
      expectedValue: '50-5000 chars',
      min: 50,
      max: 10000,
    },
  ]);

  const [evaluation, setEvaluation] = useState<AssertionEvaluationResponse | null>(null);
  const [isRunning, setIsRunning] = useState(false);

  const handleAddRule = () => {
    const newRule: AssertionRule = {
      id: `rule-${Date.now()}`,
      type: 'contains_keyword',
      description: 'New assertion rule',
      expectedValue: '',
      caseSensitive: false,
    };
    setRules((prev) => [...prev, newRule]);
  };

  const handleRemoveRule = (id: string) => {
    setRules((prev) => prev.filter((r) => r.id !== id));
  };

  const handleUpdateRule = (id: string, updated: Partial<AssertionRule>) => {
    setRules((prev) => prev.map((r) => (r.id === id ? { ...r, ...updated } : r)));
  };

  const handleRunEvaluation = async () => {
    if (!outputToTest.trim()) {
      showToast('Run a sandbox test first to produce output to evaluate.');
      return;
    }

    setIsRunning(true);
    try {
      const res = await fetch('/api/evaluate-assertions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          output: outputToTest,
          rules,
        }),
      });

      const data: AssertionEvaluationResponse = await res.json();
      setEvaluation(data);
      if (data.allPassed) {
        showToast('All assertion tests PASSED! 🛡️✅');
      } else {
        showToast(`${data.failedCount} assertion(s) failed. Inspect details below.`);
      }
    } catch (err: any) {
      showToast(err.message || 'Assertion evaluation failed.');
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
            <ShieldCheck className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-white tracking-tight">
              Assertions
            </h3>
            <p className="text-xs text-[#A1A1AA]">
              Set rules to auto-validate output.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleAddRule}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium text-[#DEC1AF] bg-[#121215] hover:bg-[#18181D] border border-white/[0.08] transition-all cursor-pointer shadow-xs"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>+ Add Rule</span>
          </button>

          <button
            type="button"
            onClick={handleRunEvaluation}
            disabled={isRunning || !outputToTest.trim()}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-xl text-xs font-semibold bg-[#DEC1AF] hover:bg-[#ebd5c8] text-[#1E140C] shadow-md transition-all cursor-pointer disabled:opacity-50"
          >
            {isRunning ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                <span>Running...</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 fill-[#1E140C]" />
                <span>Run Tests</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Rules List */}
      <div className="space-y-3">
        <div className="text-[11px] font-semibold text-[#A1A1AA] uppercase tracking-wider">
          Configured Rules ({rules.length})
        </div>

        <div className="space-y-2.5">
          {rules.map((rule) => {
            const evalResult = evaluation?.results.find((r) => r.id === rule.id);

            return (
              <div
                key={rule.id}
                className={`bg-[#0C0C0F] border rounded-xl p-3.5 space-y-2.5 transition-all ${
                  evalResult
                    ? evalResult.passed
                      ? 'border-emerald-500/30'
                      : 'border-rose-500/30'
                    : 'border-white/[0.06]'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-1">
                    {evalResult ? (
                      evalResult.passed ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      ) : (
                        <XCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                      )
                    ) : (
                      <span className="w-1.5 h-1.5 rounded-full bg-[#71717A]" />
                    )}

                    <input
                      type="text"
                      value={rule.description}
                      onChange={(e) => handleUpdateRule(rule.id, { description: e.target.value })}
                      className="bg-transparent text-xs font-medium text-white border-b border-transparent hover:border-white/20 focus:border-[#DEC1AF] focus:outline-none flex-1"
                    />
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      value={rule.type}
                      onChange={(e) =>
                        handleUpdateRule(rule.id, { type: e.target.value as AssertionType })
                      }
                      className="bg-[#121215] text-[11px] font-mono text-[#DEC1AF] px-2.5 py-1 rounded-lg border border-white/[0.08]"
                    >
                      <option value="contains_keyword">Contains</option>
                      <option value="excludes_keyword">Excludes</option>
                      <option value="regex_match">Regex Match</option>
                      <option value="json_schema">JSON Valid</option>
                      <option value="length_bounds">Length Bounds</option>
                    </select>

                    <button
                      type="button"
                      onClick={() => handleRemoveRule(rule.id)}
                      className="p-1.5 text-[#71717A] hover:text-rose-400 rounded-lg cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-12 gap-3 items-center">
                  <div className="col-span-12 sm:col-span-8">
                    <input
                      type="text"
                      value={rule.expectedValue}
                      onChange={(e) => handleUpdateRule(rule.id, { expectedValue: e.target.value })}
                      placeholder="Expected value, pattern, or keyword..."
                      className="w-full bg-[#09090B] text-xs font-mono text-white px-3 py-2 rounded-xl border border-white/[0.08] focus:border-[#DEC1AF] focus:outline-none"
                    />
                  </div>

                  {evalResult && (
                    <div
                      className={`col-span-12 sm:col-span-4 text-[11px] font-mono px-3 py-1.5 rounded-xl flex items-center justify-between ${
                        evalResult.passed
                          ? 'bg-emerald-950/40 text-emerald-300 border border-emerald-500/20'
                          : 'bg-rose-950/40 text-rose-300 border border-rose-500/20'
                      }`}
                    >
                      <span>{evalResult.actual}</span>
                      <span className="font-bold">{evalResult.passed ? 'Pass' : 'Fail'}</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
