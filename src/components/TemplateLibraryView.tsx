import React, { useState, useRef } from 'react';
import { 
  Plus, 
  Search, 
  Copy, 
  Check, 
  Star, 
  Trash2, 
  Sparkles, 
  SlidersHorizontal, 
  Code, 
  ArrowRight,
  Sliders,
  Flame,
  Award,
  Layers,
  Inbox,
  Download,
  Upload
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PromptTemplate } from '../types';
import { TemplateConfigModal } from './TemplateConfigModal';
import { TemplateCreateModal } from './TemplateCreateModal';
import { ConfirmModal } from './ConfirmModal';

const CATEGORY_COLORS: Record<string, { bg: string; text: string; border: string }> = {
  Coding: { bg: 'bg-emerald-950/40', text: 'text-emerald-300', border: 'border-emerald-500/30' },
  Marketing: { bg: 'bg-amber-950/40', text: 'text-amber-300', border: 'border-amber-500/30' },
  Business: { bg: 'bg-blue-950/40', text: 'text-blue-300', border: 'border-blue-500/30' },
  Reasoning: { bg: 'bg-purple-950/40', text: 'text-purple-300', border: 'border-purple-500/30' },
  Data: { bg: 'bg-teal-950/40', text: 'text-teal-300', border: 'border-teal-500/30' },
  Creative: { bg: 'bg-rose-950/40', text: 'text-rose-300', border: 'border-rose-500/30' },
  Academic: { bg: 'bg-sky-950/40', text: 'text-sky-300', border: 'border-sky-500/30' },
};

export const TemplateLibraryView: React.FC = () => {
  const { 
    templates, 
    addTemplate,
    deleteTemplate, 
    toggleFavoriteTemplate, 
    openOptimizerWithText, 
    showToast 
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Modals state
  const [configTemplate, setConfigTemplate] = useState<PromptTemplate | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [templateToDelete, setTemplateToDelete] = useState<string | null>(null);

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(templates, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'promptpilot_templates.json';
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Exported ${templates.length} templates to JSON! 📦`);
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const parsed = JSON.parse(evt.target?.result as string);
        if (Array.isArray(parsed)) {
          parsed.forEach((t) => {
            if (t.title && t.prompt) {
              addTemplate(t);
            }
          });
          showToast(`Successfully imported templates! ✨`);
        }
      } catch (err: any) {
        showToast('Failed to parse JSON file.');
      }
    };
    reader.readAsText(file);
  };

  const filteredTemplates = templates.filter((tpl) => {
    if (selectedCategory !== 'All' && tpl.category !== selectedCategory) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        tpl.title.toLowerCase().includes(q) ||
        tpl.description.toLowerCase().includes(q) ||
        tpl.tags.some((t) => t.toLowerCase().includes(q)) ||
        tpl.prompt.toLowerCase().includes(q)
      );
    }
    return true;
  });

  // Prompt of the Day (Spotlight)
  const promptOfTheDay = templates[0] || null;

  const handleCopy = (e: React.MouseEvent, prompt: string, id: string) => {
    e.stopPropagation();
    navigator.clipboard.writeText(prompt);
    setCopiedId(id);
    showToast('Template copied to clipboard! 📋');
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleConfirmDelete = () => {
    if (templateToDelete) {
      deleteTemplate(templateToDelete);
      setTemplateToDelete(null);
    }
  };

  return (
    <div className="flex-1 min-h-screen bg-[#09090B] text-[#EDEDF0] p-5 sm:p-8 lg:p-10 overflow-y-auto transition-colors duration-200">
      <div className="max-w-6xl mx-auto space-y-7">
        
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl lg:text-3xl font-bold tracking-tight text-white mb-1.5">
              Templates
            </h1>
            <p className="text-xs lg:text-sm text-[#D1C7BD] max-w-2xl font-normal leading-relaxed">
              Reusable prompt frameworks.
            </p>
          </div>

          <div className="flex items-center gap-2.5 self-start sm:self-auto flex-wrap">
            <input
              ref={fileInputRef}
              type="file"
              accept=".json"
              onChange={handleImportJson}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 bg-[#18181A] hover:bg-[#201F21] text-[#D1C7BD] hover:text-white border border-white/10 rounded-xl px-3.5 py-2.5 text-xs font-semibold transition-all cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Import</span>
            </button>

            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex items-center gap-1.5 bg-[#18181A] hover:bg-[#201F21] text-[#D1C7BD] hover:text-white border border-white/10 rounded-xl px-3.5 py-2.5 text-xs font-semibold transition-all cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export</span>
            </button>

            <button
              id="btn-create-template"
              onClick={() => setShowCreateModal(true)}
              className="inline-flex items-center gap-2 bg-[#3D2B1F] hover:bg-[#5E4634] active:bg-[#2A1D15] text-[#DEC1AF] border border-[#5E4634] rounded-xl px-4 py-2.5 text-xs lg:text-sm font-semibold transition-all shadow-md cursor-pointer focus-visible:ring-2 focus-visible:ring-[#DEC1AF]"
            >
              <Plus className="w-4 h-4 text-[#DEC1AF]" />
              <span>+ New Template</span>
            </button>
          </div>
        </div>

        {/* Filter and Search Bar */}
        <div className="flex flex-wrap items-center gap-3 bg-[#18181A] p-3 rounded-2xl border border-white/5 shadow-md">
          <div className="relative flex-1 min-w-[240px]">
            <Search className="w-4 h-4 text-[#D1C7BD] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search templates..."
              className="w-full bg-[#131315] text-xs text-[#E5E1E4] placeholder-[#8A7D75] pl-10 pr-4 py-2.5 rounded-xl border border-white/10 focus:border-[#DEC1AF] focus:outline-none transition-all"
            />
          </div>

          <div className="flex gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            {['All', 'Coding', 'Marketing', 'Business', 'Reasoning', 'Data', 'Academic'].map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-[#3D2B1F] text-[#DEC1AF] border border-[#5E4634] shadow-sm'
                    : 'bg-[#1C1B1D] text-[#D1C7BD] hover:text-white hover:bg-[#252427]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Templates Grid */}
        {filteredTemplates.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {filteredTemplates.map((tpl) => (
              <div
                key={tpl.id}
                onClick={() => setConfigTemplate(tpl)}
                className="bg-[#18181A] hover:bg-[#1C1B1D] border border-white/5 hover:border-[#DEC1AF]/40 rounded-2xl p-5 flex flex-col justify-between transition-all duration-200 cursor-pointer group shadow-lg space-y-4 hover:-translate-y-0.5"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    {(() => {
                      const color = CATEGORY_COLORS[tpl.category] || { bg: 'bg-[#252427]', text: 'text-[#DEC1AF]', border: 'border-white/5' };
                      return (
                        <span className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-lg border ${color.bg} ${color.text} ${color.border}`}>
                          {tpl.category}
                        </span>
                      );
                    })()}

                    <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={() => toggleFavoriteTemplate(tpl.id)}
                        aria-label="Favorite template"
                        className={`p-2 rounded-lg hover:bg-white/5 transition-colors ${
                          tpl.isFavorite ? 'text-amber-400' : 'text-[#D1C7BD] hover:text-white'
                        }`}
                      >
                        <Star className={`w-4 h-4 ${tpl.isFavorite ? 'fill-amber-400' : ''}`} />
                      </button>

                      <button
                        onClick={(e) => handleCopy(e, tpl.prompt, tpl.id)}
                        aria-label="Copy prompt template"
                        className="p-2 rounded-lg text-[#D1C7BD] hover:text-white hover:bg-white/5 transition-colors"
                      >
                        {copiedId === tpl.id ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                      </button>

                      {tpl.isCustom && (
                        <button
                          onClick={() => setTemplateToDelete(tpl.id)}
                          aria-label="Delete custom template"
                          className="p-2 rounded-lg text-[#D1C7BD] hover:text-rose-400 hover:bg-rose-950/30 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div>
                    <h3 className="font-semibold text-base text-white group-hover:text-[#DEC1AF] transition-colors leading-snug">
                      {tpl.title}
                    </h3>
                    <p className="text-xs text-[#D1C7BD] mt-1.5 line-clamp-2 leading-relaxed font-normal">
                      {tpl.description}
                    </p>
                  </div>

                  {/* Tags */}
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {tpl.tags.map((tag, idx) => (
                      <span key={idx} className="text-[10px] text-[#DEC1AF] bg-[#252427] px-2 py-0.5 rounded-md border border-white/5 font-mono">
                        #{tag}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Bottom info */}
                <div className="pt-3 border-t border-white/5 flex items-center justify-between text-xs">
                  <span className="text-[11px] text-[#DEC1AF] font-medium flex items-center gap-1">
                    <Sliders className="w-3 h-3" />
                    {tpl.variables?.length || 0} Dynamic Variables
                  </span>
                  <div className="flex items-center gap-1 text-xs text-[#DEC1AF] font-semibold group-hover:translate-x-1 transition-transform">
                    <span>Configure</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-[#18181A] border border-dashed border-white/10 rounded-2xl p-12 text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-[#3D2B1F] border border-[#5E4634] text-[#DEC1AF] flex items-center justify-center mx-auto">
              <Inbox className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-white">No Templates Found</h3>
              <p className="text-xs text-[#D1C7BD] mt-1 max-w-sm mx-auto">
                No prompt templates match your search criteria. Try clearing the filter or creating a custom template.
              </p>
            </div>
            <button
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('All');
              }}
              className="px-4 py-2 bg-[#252427] hover:bg-[#2E2D32] text-xs font-semibold text-white rounded-xl border border-white/10 cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        )}
      </div>

      {/* Dynamic Variable Configuration Modal */}
      <TemplateConfigModal
        template={configTemplate}
        isOpen={Boolean(configTemplate)}
        onClose={() => setConfigTemplate(null)}
      />

      {/* New Template Creation Modal */}
      <TemplateCreateModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
      />

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={Boolean(templateToDelete)}
        title="Delete Custom Template"
        message="Are you sure you want to permanently delete this template from your library?"
        confirmLabel="Delete Template"
        onConfirm={handleConfirmDelete}
        onCancel={() => setTemplateToDelete(null)}
      />
    </div>
  );
};
