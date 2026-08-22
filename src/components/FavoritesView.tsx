import React from 'react';
import { Star, Sparkles, LayoutTemplate, History, ArrowRight, Copy, Check, BookmarkCheck, Heart } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const FavoritesView: React.FC = () => {
  const { 
    logs, 
    templates, 
    setSelectedLog, 
    toggleFavoriteLog, 
    toggleFavoriteTemplate, 
    openOptimizerWithText, 
    setActiveTab,
    showToast 
  } = useApp();

  const favoriteLogs = logs.filter((l) => l.isFavorite);
  const favoriteTemplates = templates.filter((t) => t.isFavorite);
  const [copiedId, setCopiedId] = React.useState<string | null>(null);

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    showToast('Prompt copied to clipboard! 📋');
    setTimeout(() => setCopiedId(null), 2000);
  };

  const hasAnyFavorites = favoriteLogs.length > 0 || favoriteTemplates.length > 0;

  return (
    <div className="flex-1 min-h-screen bg-[#09090B] text-[#EDEDF0] p-5 sm:p-8 lg:p-10 overflow-y-auto space-y-8 transition-colors duration-200">
      <div>
        <div className="flex items-center gap-2 mb-1.5">
          <Star className="w-5 h-5 text-amber-400 fill-amber-400" />
          <h1 className="text-2xl lg:text-3xl font-bold tracking-tight text-white">
            Favorites
          </h1>
        </div>
        <p className="text-xs lg:text-sm text-[#D1C7BD] max-w-2xl font-normal leading-relaxed">
          Your best prompts, one tap away.
        </p>
      </div>

      {!hasAnyFavorites ? (
        <div className="bg-[#18181A] border border-dashed border-white/10 rounded-3xl p-12 text-center space-y-5 max-w-xl mx-auto shadow-xl">
          <div className="w-16 h-16 rounded-2xl bg-[#3D2B1F] border border-[#5E4634] text-amber-400 flex items-center justify-center mx-auto shadow-inner">
            <Star className="w-8 h-8 fill-amber-400/20" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-white">No starred prompts yet</h3>
            <p className="text-xs text-[#D1C7BD] mt-1.5 max-w-sm mx-auto leading-relaxed">
              Star your best optimization runs and template architectures to pin them here for instant 1-click access anytime.
            </p>
          </div>
          <div className="flex items-center justify-center gap-3 pt-2">
            <button
              onClick={() => setActiveTab('templates')}
              className="inline-flex items-center gap-2 bg-[#3D2B1F] hover:bg-[#5E4634] active:bg-[#2A1D15] text-[#DEC1AF] border border-[#5E4634] px-4 py-2.5 rounded-xl text-xs font-semibold shadow-md transition-all cursor-pointer focus-visible:ring-2 focus-visible:ring-[#DEC1AF]"
            >
              <LayoutTemplate className="w-4 h-4" />
              <span>Browse Templates →</span>
            </button>
            <button
              onClick={() => setActiveTab('history')}
              className="inline-flex items-center gap-2 bg-[#252427] hover:bg-[#2E2D32] text-white border border-white/10 px-4 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer focus-visible:ring-2"
            >
              <History className="w-4 h-4 text-[#DEC1AF]" />
              <span>View History</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-10">
          {/* Favorite Optimization Logs */}
          <div className="space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-white/5">
              <div className="flex items-center gap-2 text-white font-semibold text-sm sm:text-base">
                <History className="w-4 h-4 text-[#DEC1AF]" />
                <h2>Favorite Optimization Runs ({favoriteLogs.length})</h2>
              </div>
            </div>

            {favoriteLogs.length === 0 ? (
              <div className="bg-[#18181A] border border-white/5 rounded-2xl p-6 text-center text-[#D1C7BD] text-xs">
                No prompt logs starred yet. Click the star icon on any entry in your History tab.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {favoriteLogs.map((log) => (
                  <div
                    key={log.id}
                    onClick={() => setSelectedLog(log)}
                    className="bg-[#18181A] hover:bg-[#1C1B1D] border border-white/5 hover:border-[#DEC1AF]/40 rounded-2xl p-5 transition-all space-y-3 cursor-pointer group shadow-lg"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold uppercase px-2.5 py-1 rounded-lg bg-[#252427] text-[#DEC1AF] border border-white/5">
                          {log.category}
                        </span>
                        <span className="text-xs text-white font-medium">{log.model}</span>
                      </div>
                      <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                        <span className={`text-xs font-bold px-2 py-0.5 rounded-full border font-mono ${
                          (Number(log.score || 9.2)) >= 8.0
                            ? 'score-circle-success'
                            : (Number(log.score || 9.2)) >= 5.0
                            ? 'score-circle-warning'
                            : 'score-circle-danger'
                        }`}>
                          ★ {(Number(log.score || 9.2)).toFixed(1)}
                        </span>
                        <button
                          onClick={() => toggleFavoriteLog(log.id)}
                          aria-label="Unstar prompt log"
                          className="text-amber-400 p-1.5 hover:bg-white/5 rounded-lg transition-colors"
                        >
                          <Star className="w-4 h-4 fill-amber-400" />
                        </button>
                      </div>
                    </div>

                    <p className="text-xs text-[#E5E1E4] font-mono leading-relaxed line-clamp-3 bg-black/40 p-3.5 rounded-xl border border-white/5">
                      {log.optimizedPrompt}
                    </p>

                    <div className="flex items-center justify-between text-xs text-[#D1C7BD] pt-1">
                      <span>{log.timestamp}</span>
                      <span className="text-[#DEC1AF] group-hover:translate-x-0.5 transition-transform flex items-center gap-1 font-medium">
                        Inspect Details <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Favorite Templates */}
          <div className="space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-white/5">
              <div className="flex items-center gap-2 text-white font-semibold text-sm sm:text-base">
                <LayoutTemplate className="w-4 h-4 text-[#DEC1AF]" />
                <h2>Favorite Templates ({favoriteTemplates.length})</h2>
              </div>
            </div>

            {favoriteTemplates.length === 0 ? (
              <div className="bg-[#18181A] border border-white/5 rounded-2xl p-6 text-center text-[#D1C7BD] text-xs">
                No templates starred yet. Browse the Template Library to star your favorites.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {favoriteTemplates.map((tpl) => (
                  <div
                    key={tpl.id}
                    className="bg-[#18181A] border border-white/5 rounded-2xl p-5 space-y-3 shadow-lg"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase px-2.5 py-1 rounded-lg bg-[#252427] text-[#DEC1AF] border border-white/5">
                        {tpl.category}
                      </span>
                      <button
                        onClick={() => toggleFavoriteTemplate(tpl.id)}
                        aria-label="Unstar template"
                        className="text-amber-400 p-1.5 hover:bg-white/5 rounded-lg transition-colors"
                      >
                        <Star className="w-4 h-4 fill-amber-400" />
                      </button>
                    </div>

                    <div>
                      <h4 className="text-sm font-semibold text-white">{tpl.title}</h4>
                      <p className="text-xs text-[#D1C7BD] mt-1 line-clamp-2 leading-relaxed">{tpl.description}</p>
                    </div>

                    <div className="pt-2 flex items-center justify-end gap-2">
                      <button
                        onClick={() => handleCopy(tpl.prompt, tpl.id)}
                        className="text-xs text-[#D1C7BD] hover:text-white px-3 py-1.5 rounded-xl bg-[#252427] hover:bg-[#2E2D32] border border-white/10 flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        {copiedId === tpl.id ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedId === tpl.id ? 'Copied' : 'Copy'}</span>
                      </button>
                      <button
                        onClick={() => openOptimizerWithText(tpl.prompt, tpl.category, tpl.recommendedModel)}
                        className="text-xs font-semibold text-[#DEC1AF] bg-[#3D2B1F] hover:bg-[#5E4634] px-3.5 py-1.5 rounded-xl border border-[#5E4634] flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Use Prompt</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
