import React, { useState, useMemo } from 'react';
import { 
  Download, 
  Search, 
  ChevronDown, 
  SlidersHorizontal, 
  ArrowRight, 
  Copy, 
  Check, 
  Star, 
  Trash2, 
  Sparkles, 
  ChevronLeft, 
  ChevronRight, 
  ExternalLink,
  RotateCw,
  Inbox
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PromptLog } from '../types';
import { exportLogsToCSV } from '../utils/exportCsv';
import { ConfirmModal } from './ConfirmModal';

export const OptimizationLogView: React.FC = () => {
  const { 
    logs, 
    setSelectedLog, 
    toggleFavoriteLog, 
    deleteLog, 
    clearAllLogs, 
    openOptimizerWithText, 
    showToast 
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedModel, setSelectedModel] = useState<string>('All');
  const [selectedDateRange, setSelectedDateRange] = useState<string>('all');
  const [sortOrder, setSortOrder] = useState<'newest' | 'score' | 'tokens'>('newest');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const itemsPerPage = 8;

  // Filter logs based on inputs
  const filteredLogs = useMemo(() => {
    return logs.filter((log) => {
      // Search
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesOriginal = log.originalPrompt.toLowerCase().includes(q);
        const matchesOptimized = log.optimizedPrompt.toLowerCase().includes(q);
        const matchesCat = log.category.toLowerCase().includes(q);
        const matchesModel = log.model.toLowerCase().includes(q);
        if (!matchesOriginal && !matchesOptimized && !matchesCat && !matchesModel) {
          return false;
        }
      }

      // Category
      if (selectedCategory !== 'All' && log.category !== selectedCategory) {
        return false;
      }

      // Model
      if (selectedModel !== 'All' && log.model !== selectedModel) {
        return false;
      }

      // Date Range
      if (selectedDateRange === '7days') {
        const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
        if (log.createdAt < sevenDaysAgo) return false;
      } else if (selectedDateRange === 'today') {
        const startOfDay = new Date().setHours(0, 0, 0, 0);
        if (log.createdAt < startOfDay) return false;
      } else if (selectedDateRange === '30days') {
        const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
        if (log.createdAt < thirtyDaysAgo) return false;
      }

      return true;
    }).sort((a, b) => {
      if (sortOrder === 'score') return b.score - a.score;
      if (sortOrder === 'tokens') return b.optimizedTokens - a.optimizedTokens;
      return b.createdAt - a.createdAt;
    });
  }, [logs, searchQuery, selectedCategory, selectedModel, selectedDateRange, sortOrder]);

  const totalPages = Math.max(1, Math.ceil(filteredLogs.length / itemsPerPage));
  const paginatedLogs = filteredLogs.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const handleCopy = (e: React.MouseEvent, text: string, id: string) => {
    e.stopPropagation();
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    showToast('Optimized prompt copied to clipboard! 📋');
    setTimeout(() => setCopiedId(null), 2000);
  };

  const getScoreStyle = (score: number) => {
    if (score >= 8.0) {
      return 'score-circle-success';
    } else if (score >= 5.0) {
      return 'score-circle-warning';
    } else {
      return 'score-circle-danger';
    }
  };

  return (
    <div className="flex-1 min-h-screen bg-[#09090B] text-[#EDEDF0] p-5 sm:p-8 lg:p-10 overflow-y-auto transition-colors duration-200">
      <div className="max-w-7xl mx-auto space-y-7">
        
        {/* Header Section */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl lg:text-3xl font-bold tracking-tight text-white mb-1.5">
              History
            </h1>
            <p className="text-xs lg:text-sm text-[#D1C7BD] max-w-2xl font-normal leading-relaxed">
              Your past runs, scored and searchable.
            </p>
          </div>

          {/* Header Actions */}
          <div className="flex items-center gap-2.5 self-start flex-wrap">
            {logs.length > 0 && (
              <button
                id="btn-clear-all-history"
                onClick={() => setShowClearConfirm(true)}
                className="inline-flex items-center gap-1.5 bg-[#1C1B1D] hover:bg-rose-950/40 active:bg-[#131315] text-[#D1C7BD] hover:text-rose-300 border border-white/10 hover:border-rose-500/30 rounded-xl px-3.5 py-2.5 text-xs font-semibold transition-all shadow-sm cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear All</span>
              </button>
            )}

            {/* Export JSON Action */}
            <button
              id="btn-export-json"
              disabled={filteredLogs.length === 0}
              onClick={() => {
                const blob = new Blob([JSON.stringify(filteredLogs, null, 2)], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `promptpilot_history_${new Date().toISOString().slice(0, 10)}.json`;
                a.click();
                URL.revokeObjectURL(url);
                showToast(`Exported ${filteredLogs.length} records to JSON`);
              }}
              className="inline-flex items-center gap-1.5 bg-[#18181A] hover:bg-[#201F21] text-[#D1C7BD] hover:text-white disabled:opacity-40 border border-white/10 rounded-xl px-3.5 py-2.5 text-xs font-semibold transition-all cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export JSON</span>
            </button>

            {/* Export CSV Action */}
            <button
              id="btn-export-csv"
              disabled={filteredLogs.length === 0}
              onClick={() => {
                exportLogsToCSV(filteredLogs);
                showToast(`Exported ${filteredLogs.length} records to CSV`);
              }}
              className="inline-flex items-center gap-2 bg-[#3D2B1F] hover:bg-[#5E4634] active:bg-[#2A1D15] text-[#DEC1AF] disabled:opacity-40 disabled:cursor-not-allowed border border-[#5E4634] rounded-xl px-4 py-2.5 text-xs font-semibold transition-all shadow-md group cursor-pointer focus-visible:ring-2 focus-visible:ring-[#DEC1AF]"
            >
              <Download className="w-4 h-4 text-[#DEC1AF] group-hover:-translate-y-0.5 transition-transform" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        {/* Filter and Control Bar */}
        <div className="flex flex-wrap items-center gap-3 bg-[#18181A] p-3 rounded-2xl border border-white/5 shadow-md">
          {/* Search Field */}
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-[#D1C7BD] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="input-search-prompts"
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search history..."
              className="w-full bg-[#131315] text-xs text-[#E5E1E4] placeholder-[#8A7D75] pl-10 pr-4 py-2.5 rounded-xl border border-white/10 focus:border-[#DEC1AF] focus:outline-none transition-all"
            />
          </div>

          {/* Date Dropdown */}
          <div className="relative">
            <select
              id="select-filter-date"
              value={selectedDateRange}
              onChange={(e) => {
                setSelectedDateRange(e.target.value);
                setCurrentPage(1);
              }}
              aria-label="Filter by date range"
              className="appearance-none bg-[#131315] hover:bg-[#1C1B1D] text-xs font-medium text-[#E5E1E4] pl-3 pr-8 py-2.5 rounded-xl border border-white/10 cursor-pointer focus:outline-none focus:border-[#DEC1AF] transition-colors"
            >
              <option value="all">Date: All</option>
              <option value="today">Date: Today</option>
              <option value="7days">Date: 7 Days</option>
              <option value="30days">Date: 30 Days</option>
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-[#D1C7BD] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          {/* Model Dropdown */}
          <div className="relative">
            <select
              id="select-filter-model"
              value={selectedModel}
              onChange={(e) => {
                setSelectedModel(e.target.value);
                setCurrentPage(1);
              }}
              aria-label="Filter by model"
              className="appearance-none bg-[#131315] hover:bg-[#1C1B1D] text-xs font-medium text-[#E5E1E4] pl-3 pr-8 py-2.5 rounded-xl border border-white/10 cursor-pointer focus:outline-none focus:border-[#DEC1AF] transition-colors"
            >
              <option value="All">Model: All</option>
              <option value="Gemini 3.7 Flash">Model: Gemini 3.7 Flash</option>
              <option value="Gemini 3.1 Pro">Model: Gemini 3.1 Pro</option>
              <option value="GPT-4o">Model: GPT-4o</option>
              <option value="Claude 3.5 Sonnet">Model: Claude 3.5 Sonnet</option>
              <option value="DeepSeek-V3">Model: DeepSeek-V3</option>
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-[#D1C7BD] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          {/* Category Dropdown */}
          <div className="relative">
            <select
              id="select-filter-category"
              value={selectedCategory}
              onChange={(e) => {
                setSelectedCategory(e.target.value);
                setCurrentPage(1);
              }}
              aria-label="Filter by category"
              className="appearance-none bg-[#131315] hover:bg-[#1C1B1D] text-xs font-medium text-[#E5E1E4] pl-3 pr-8 py-2.5 rounded-xl border border-white/10 cursor-pointer focus:outline-none focus:border-[#DEC1AF] transition-colors"
            >
              <option value="All">Category: All</option>
              <option value="Coding">Category: Coding</option>
              <option value="Marketing">Category: Marketing</option>
              <option value="Creative">Category: Creative</option>
              <option value="Business">Category: Business</option>
              <option value="Reasoning">Category: Reasoning</option>
              <option value="Data">Category: Data</option>
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-[#D1C7BD] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          {/* Sort Toggle */}
          <button
            id="btn-toggle-sort"
            onClick={() => {
              const nextSort = sortOrder === 'newest' ? 'score' : sortOrder === 'score' ? 'tokens' : 'newest';
              setSortOrder(nextSort);
            }}
            title={`Sorted by: ${sortOrder}`}
            className="p-2.5 bg-[#131315] hover:bg-[#1C1B1D] text-[#D1C7BD] hover:text-[#DEC1AF] rounded-xl border border-white/10 transition-colors cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4" />
          </button>
        </div>

        {/* Main Table */}
        <div className="bg-[#18181A] border border-white/5 rounded-2xl overflow-hidden shadow-2xl">
          {/* Table Column Headers */}
          <div className="grid grid-cols-12 gap-4 px-6 py-3.5 bg-[#141416] border-b border-white/5 text-[11px] font-semibold tracking-wider text-[#D1C7BD] uppercase">
            <div className="col-span-1 text-center">Score</div>
            <div className="col-span-4">Prompt</div>
            <div className="col-span-6">Optimized</div>
            <div className="col-span-1 text-right">—</div>
          </div>

          {/* Table Rows */}
          {paginatedLogs.length === 0 ? (
            <div className="py-20 px-6 text-center text-[#D1C7BD] flex flex-col items-center justify-center space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-[#3D2B1F] border border-[#5E4634] flex items-center justify-center text-[#DEC1AF] shadow-inner">
                <Inbox className="w-7 h-7" />
              </div>
              <div>
                <p className="text-base font-semibold text-white">No history yet</p>
                <p className="text-xs text-[#D1C7BD] mt-1 max-w-sm mx-auto leading-relaxed">
                  Run your first optimization to get started.
                </p>
              </div>
              <button
                onClick={() => openOptimizerWithText('')}
                className="mt-2 inline-flex items-center gap-2 bg-[#3D2B1F] hover:bg-[#5E4634] active:bg-[#2A1D15] text-[#DEC1AF] border border-[#5E4634] px-4 py-2 rounded-xl text-xs font-semibold shadow-md transition-all cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Optimize</span>
              </button>
            </div>
          ) : (
            <div className="divide-y divide-white/5">
              {paginatedLogs.map((log) => {
                const scoreStyle = getScoreStyle(log.score);
                return (
                  <div
                    key={log.id}
                    id={`log-row-${log.id}`}
                    onClick={() => setSelectedLog(log)}
                    className="grid grid-cols-12 gap-4 px-6 py-5 hover:bg-[#1C1B1D] transition-colors duration-150 cursor-pointer group items-start"
                  >
                    {/* Score Column */}
                    <div className="col-span-1 flex flex-col items-center justify-center pt-1 gap-1">
                      <div className={`w-10 h-10 rounded-2xl border flex items-center justify-center font-bold text-sm shadow-inner transition-transform group-hover:scale-105 font-mono ${scoreStyle}`}>
                        {(Number(log.enhancedScore || log.score || 9.0)).toFixed(1)}
                      </div>
                      {typeof log.originalScore === 'number' && (
                        <span className="text-[9px] font-mono text-[#DEC1AF] bg-[#3D2B1F] border border-[#5E4634] px-1 py-0.2 rounded font-semibold whitespace-nowrap">
                          +{Number(((log.enhancedScore || log.score || 9.0) - log.originalScore).toFixed(1))}
                        </span>
                      )}
                    </div>

                    {/* Original Prompt Column */}
                    <div className="col-span-4 space-y-2 pr-2">
                      <div className="flex items-center gap-2">
                        <span className="inline-block uppercase text-[10px] tracking-wider font-semibold px-2 py-0.5 rounded-lg bg-[#252427] text-[#DEC1AF] border border-white/5">
                          {log.category}
                        </span>
                        <span className="text-xs text-[#D1C7BD] font-mono">{log.timestamp}</span>
                      </div>
                      <p className="text-xs sm:text-sm text-[#E5E1E4] font-normal leading-relaxed line-clamp-3">
                        {log.originalPrompt}
                      </p>
                      <div className="text-[11px] text-[#D1C7BD] font-mono">
                        ~{log.originalTokens} tokens
                      </div>
                    </div>

                    {/* Optimized Prompt Column */}
                    <div className="col-span-6 space-y-2 pr-2">
                      <div className="flex items-center gap-2 text-xs text-[#D1C7BD]">
                        <div className="w-1.5 h-1.5 rounded-full bg-[#DEC1AF]" />
                        <span className="font-medium text-[#DEC1AF]">{log.model}</span>
                      </div>

                      <div className="flex items-start gap-2">
                        <span className="text-[#DEC1AF] font-bold text-sm shrink-0 mt-0.5">→</span>
                        <p className="text-xs sm:text-sm text-white font-normal leading-relaxed line-clamp-3 font-sans">
                          {log.optimizedPrompt}
                        </p>
                      </div>

                      <div className="flex items-center gap-3 pt-0.5">
                        <span className="text-[11px] text-emerald-400 font-mono">
                          ~{log.optimizedTokens} tokens
                        </span>
                        {log.techniquesApplied && log.techniquesApplied.length > 0 && (
                          <span className="text-[10px] text-[#DEC1AF] bg-[#252427] px-2 py-0.5 rounded-md border border-white/5 font-mono">
                            {log.techniquesApplied[0]}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Actions Column */}
                    <div className="col-span-1 flex flex-col items-end gap-2 pt-1" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100 transition-opacity">
                        {/* Copy */}
                        <button
                          title="Copy Optimized Prompt"
                          aria-label="Copy optimized prompt"
                          onClick={(e) => handleCopy(e, log.optimizedPrompt, log.id)}
                          className="p-1.5 text-[#D1C7BD] hover:text-[#DEC1AF] hover:bg-[#252427] rounded-lg transition-colors cursor-pointer"
                        >
                          {copiedId === log.id ? (
                            <Check className="w-4 h-4 text-emerald-400" />
                          ) : (
                            <Copy className="w-4 h-4" />
                          )}
                        </button>

                        {/* Favorite */}
                        <button
                          title={log.isFavorite ? 'Remove from favorites' : 'Add to favorites'}
                          aria-label="Favorite prompt log"
                          onClick={() => toggleFavoriteLog(log.id)}
                          className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                            log.isFavorite ? 'text-amber-400 hover:bg-[#252427]' : 'text-[#D1C7BD] hover:text-[#DEC1AF] hover:bg-[#252427]'
                          }`}
                        >
                          <Star className={`w-4 h-4 ${log.isFavorite ? 'fill-amber-400' : ''}`} />
                        </button>

                        {/* Expand / View Details */}
                        <button
                          title="Inspect Score Breakdown & Test"
                          aria-label="Inspect prompt log details"
                          onClick={() => setSelectedLog(log)}
                          className="p-1.5 text-[#D1C7BD] hover:text-[#DEC1AF] hover:bg-[#252427] rounded-lg transition-colors cursor-pointer"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </button>
                      </div>

                      <button
                        title="Re-optimize this prompt"
                        onClick={() => openOptimizerWithText(log.originalPrompt, log.category, log.model)}
                        className="text-[11px] text-[#DEC1AF] hover:underline flex items-center gap-1 mt-1 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                      >
                        <RotateCw className="w-3 h-3" />
                        <span>Re-tune</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Pagination Footer */}
          <div className="flex flex-col sm:flex-row items-center justify-between px-6 py-4 bg-[#141416] border-t border-white/5 text-xs text-[#D1C7BD] gap-3">
            <div>
              Showing {filteredLogs.length > 0 ? (currentPage - 1) * itemsPerPage + 1 : 0}-
              {Math.min(currentPage * itemsPerPage, filteredLogs.length)} of {filteredLogs.length} records
            </div>

            <div className="flex items-center gap-1.5">
              <button
                id="btn-prev-page"
                disabled={currentPage === 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                aria-label="Previous page"
                className="p-1.5 rounded-lg bg-[#201F21] text-white disabled:opacity-30 disabled:cursor-not-allowed hover:bg-[#2A2A2C] transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                <button
                  key={pageNum}
                  onClick={() => setCurrentPage(pageNum)}
                  className={`w-7 h-7 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    currentPage === pageNum
                      ? 'bg-[#3D2B1F] text-[#DEC1AF] border border-[#5E4634]'
                      : 'bg-[#201F21] text-[#D1C7BD] hover:bg-[#2A2A2C] hover:text-white'
                  }`}
                >
                  {pageNum}
                </button>
              ))}

              <button
                id="btn-next-page"
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                aria-label="Next page"
                className="p-1.5 rounded-lg bg-[#201F21] text-white disabled:opacity-30 disabled:cursor-not-allowed hover:bg-[#2A2A2C] transition-colors cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Clear All Confirmation Modal */}
      <ConfirmModal
        isOpen={showClearConfirm}
        title="Clear Optimization History"
        message="Are you sure you want to delete all optimization log records? This cannot be undone."
        confirmLabel="Clear All History"
        onConfirm={() => {
          clearAllLogs();
          setShowClearConfirm(false);
        }}
        onCancel={() => setShowClearConfirm(false)}
      />
    </div>
  );
};
