import React, { useState } from 'react';
import { FileEdit, Plus, Trash2, Sparkles, Clock, ArrowRight, BookOpen, Inbox } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CategoryType, ModelType } from '../types';
import { ConfirmModal } from './ConfirmModal';

export const DraftsView: React.FC = () => {
  const { drafts, saveDraft, deleteDraft, openOptimizerWithText, setIsOptimizerOpen, showToast } = useApp();
  const [newTitle, setNewTitle] = useState('');
  const [newContent, setNewContent] = useState('');
  const [newCategory, setNewCategory] = useState<CategoryType>('Coding');
  const [draftToDelete, setDraftToDelete] = useState<string | null>(null);

  const handleAddNewDraft = () => {
    if (!newContent.trim()) {
      showToast('Draft content cannot be empty');
      return;
    }
    saveDraft({
      title: newTitle.trim() || 'Untitled Draft',
      content: newContent.trim(),
      category: newCategory,
      targetModel: 'Gemini 3.7 Flash',
      goal: 'Max Quality',
    });
    setNewTitle('');
    setNewContent('');
  };

  const handleConfirmDelete = () => {
    if (draftToDelete) {
      deleteDraft(draftToDelete);
      setDraftToDelete(null);
    }
  };

  return (
    <div className="flex-1 min-h-screen bg-[#09090B] text-[#EDEDF0] p-5 sm:p-8 lg:p-10 overflow-y-auto transition-colors duration-200">
      <div className="max-w-6xl mx-auto space-y-7">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold tracking-tight text-white mb-1.5">
            Drafts
          </h1>
          <p className="text-xs lg:text-sm text-[#D1C7BD] max-w-2xl font-normal leading-relaxed">
            Unfinished prompts, saved for later.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Quick Draft Editor */}
          <div className="lg:col-span-5 bg-[#18181A] border border-white/10 rounded-2xl p-5 space-y-4 shadow-xl">
            <div className="flex items-center gap-2 pb-3 border-b border-white/5">
              <div className="w-8 h-8 rounded-xl bg-[#3D2B1F] border border-[#5E4634] text-[#DEC1AF] flex items-center justify-center">
                <FileEdit className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-semibold text-sm text-white">Create New Draft</h3>
                <p className="text-[11px] text-[#D1C7BD]">Persisted locally in your browser</p>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#D1C7BD] mb-1">Title</label>
              <input
                type="text"
                placeholder="Draft title (e.g. Stripe Webhook Handler Prompt)"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                className="w-full bg-[#131315] text-xs text-white p-2.5 rounded-xl border border-white/10 focus:border-[#DEC1AF] focus:outline-none transition-colors"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#D1C7BD] mb-1">Category</label>
              <select
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value as CategoryType)}
                className="w-full bg-[#131315] text-xs text-white p-2.5 rounded-xl border border-white/10 focus:border-[#DEC1AF]"
              >
                <option value="Coding">Coding</option>
                <option value="Marketing">Marketing</option>
                <option value="Business">Business</option>
                <option value="Reasoning">Reasoning</option>
                <option value="Data">Data</option>
                <option value="Creative">Creative</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#D1C7BD] mb-1">Raw Prompt Notes</label>
              <textarea
                rows={6}
                placeholder="Jot down raw thoughts, requirements, or test prompts..."
                value={newContent}
                onChange={(e) => setNewContent(e.target.value)}
                className="w-full bg-[#131315] text-xs font-mono text-white p-3 rounded-xl border border-white/10 focus:border-[#DEC1AF] focus:outline-none leading-relaxed resize-y"
              />
            </div>

            <button
              onClick={handleAddNewDraft}
              className="w-full py-2.5 bg-[#3D2B1F] hover:bg-[#5E4634] active:bg-[#2A1D15] text-[#DEC1AF] border border-[#5E4634] rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer shadow-md focus-visible:ring-2 focus-visible:ring-[#DEC1AF]"
            >
              <Plus className="w-4 h-4" />
              <span>Save to Scratchpad</span>
            </button>
          </div>

          {/* Right: Saved Drafts List */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-center justify-between text-xs text-[#D1C7BD] px-1 pb-1">
              <span className="font-semibold text-white">Active Drafts ({drafts.length})</span>
              <span>Sorted by last updated</span>
            </div>

            {drafts.length === 0 ? (
              <div className="bg-[#18181A] border border-dashed border-white/10 rounded-2xl p-12 text-center space-y-4 shadow-md">
                <div className="w-12 h-12 rounded-2xl bg-[#3D2B1F] border border-[#5E4634] text-[#DEC1AF] flex items-center justify-center mx-auto">
                  <Inbox className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-white">No saved drafts</h3>
                  <p className="text-xs text-[#D1C7BD] mt-1 max-w-sm mx-auto leading-relaxed">
                    Write raw prompt ideas in the scratchpad on the left or start an optimization directly.
                  </p>
                </div>
                <button
                  onClick={() => setIsOptimizerOpen(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#3D2B1F] hover:bg-[#5E4634] text-[#DEC1AF] text-xs font-semibold rounded-xl border border-[#5E4634] transition-all cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Start Live Optimization</span>
                </button>
              </div>
            ) : (
              <div className="space-y-3.5">
                {drafts.map((draft) => (
                  <div
                    key={draft.id}
                    className="bg-[#18181A] hover:bg-[#1C1B1D] border border-white/5 hover:border-[#DEC1AF]/40 rounded-2xl p-5 transition-all space-y-3 group shadow-md"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-lg bg-[#252427] text-[#DEC1AF] border border-white/5">
                          {draft.category}
                        </span>
                        <h4 className="text-sm font-semibold text-white">{draft.title}</h4>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => setDraftToDelete(draft.id)}
                          aria-label="Delete draft"
                          className="p-1.5 text-[#D1C7BD] hover:text-rose-400 rounded-lg hover:bg-rose-950/20 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <p className="text-xs text-[#E5E1E4] font-mono leading-relaxed line-clamp-3 bg-[#131315] p-3.5 rounded-xl border border-white/5 whitespace-pre-wrap">
                      {draft.content}
                    </p>

                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[11px] text-[#D1C7BD] flex items-center gap-1">
                        <Clock className="w-3 h-3 text-[#DEC1AF]" />
                        Last updated {new Date(draft.lastModified).toLocaleDateString()}
                      </span>

                      <button
                        onClick={() => openOptimizerWithText(draft.content, draft.category, draft.targetModel)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#DEC1AF] hover:text-white bg-[#3D2B1F] hover:bg-[#5E4634] px-3.5 py-1.5 rounded-xl border border-[#5E4634] transition-all cursor-pointer focus-visible:ring-2 focus-visible:ring-[#DEC1AF]"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Send to Optimizer</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={Boolean(draftToDelete)}
        title="Delete Draft"
        message="Are you sure you want to delete this draft from your scratchpad? This action cannot be undone."
        confirmLabel="Delete Draft"
        onConfirm={handleConfirmDelete}
        onCancel={() => setDraftToDelete(null)}
      />
    </div>
  );
};
