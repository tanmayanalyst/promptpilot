import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { PromptTemplate, CategoryType, ModelType } from '../types';
import { X, Plus, Sparkles, Tag, Layers, Sliders } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ALL_MODELS, getModelStatus } from '../utils/modelStatus';

interface TemplateCreateModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const CATEGORIES: CategoryType[] = ['Coding', 'Marketing', 'Creative', 'Business', 'Reasoning', 'Data', 'Academic'];

export const TemplateCreateModal: React.FC<TemplateCreateModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { addTemplate, showToast, settings, envKeyInfo } = useApp();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<CategoryType>('Coding');
  const [model, setModel] = useState<ModelType>('Gemini 3.7 Flash');
  const [promptText, setPromptText] = useState('');
  const [tagInput, setTagInput] = useState('');
  const [tags, setTags] = useState<string[]>(['Custom', 'Production']);

  if (!isOpen) return null;

  const handleAddTag = () => {
    if (tagInput.trim() && !tags.includes(tagInput.trim())) {
      setTags([...tags, tagInput.trim().replace(/^#/, '')]);
      setTagInput('');
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setTags(tags.filter((t) => t !== tagToRemove));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !promptText.trim()) {
      showToast('Title and prompt template body are required');
      return;
    }

    // Auto extract variables from [variable] format
    const matches = promptText.match(/\[([^\]]+)\]/g);
    const extractedVars = matches ? Array.from(new Set(matches.map((m) => m.replace(/[\[\]]/g, '')))) : [];

    addTemplate({
      title: title.trim(),
      description: description.trim() || 'Custom community template architecture.',
      category,
      recommendedModel: model,
      prompt: promptText.trim(),
      variables: extractedVars,
      score: 9.5,
      tags,
      isFavorite: false,
    });

    onClose();
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 15 }}
          className="bg-[#18181A] border border-white/10 rounded-2xl w-full max-w-xl max-h-[90vh] overflow-hidden flex flex-col shadow-2xl relative"
          role="dialog"
          aria-modal="true"
        >
          {/* Header */}
          <div className="px-6 py-4 bg-[#1C1B1D] border-b border-white/5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#3D2B1F] border border-[#5E4634] text-[#DEC1AF] flex items-center justify-center font-bold">
                <Plus className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-white">New Template</h3>
                <p className="text-xs text-[#D1C7BD] mt-0.5">Reusable prompt frameworks.</p>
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

          {/* Form Body */}
          <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#D1C7BD] uppercase tracking-wider mb-1.5">
                Template Title *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Microservices Refactoring Architect"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full bg-[#1C1B1D] border border-white/10 rounded-xl px-3.5 py-2 text-xs text-white placeholder-[#8A7D75] focus:outline-none focus:border-[#DEC1AF] transition-colors"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#D1C7BD] uppercase tracking-wider mb-1.5">
                Description
              </label>
              <input
                type="text"
                placeholder="Brief summary of when to use this template..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full bg-[#1C1B1D] border border-white/10 rounded-xl px-3.5 py-2 text-xs text-white placeholder-[#8A7D75] focus:outline-none focus:border-[#DEC1AF] transition-colors"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#D1C7BD] uppercase tracking-wider mb-1.5">
                  Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as CategoryType)}
                  className="w-full bg-[#1C1B1D] border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#DEC1AF] transition-colors"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#D1C7BD] uppercase tracking-wider mb-1.5">
                  Target Model
                </label>
                <select
                  value={model}
                  onChange={(e) => setModel(e.target.value as ModelType)}
                  className="w-full bg-[#1C1B1D] border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#DEC1AF] transition-colors"
                >
                  {ALL_MODELS.map((m) => {
                    const status = getModelStatus(m, settings.apiKeys, envKeyInfo.hasGeminiKey);
                    return (
                      <option key={m} value={m}>
                        {status.selectOptionLabel}
                      </option>
                    );
                  })}
                </select>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold text-[#D1C7BD] uppercase tracking-wider">
                  Prompt Body * (Use [Variable] for dynamic placeholders)
                </label>
              </div>
              <textarea
                rows={5}
                required
                placeholder="Act as an expert [Role]. Perform [Task] for [Target Audience] with constraints: [Constraints]..."
                value={promptText}
                onChange={(e) => setPromptText(e.target.value)}
                className="w-full bg-[#1C1B1D] border border-white/10 rounded-xl p-3.5 text-xs text-white placeholder-[#8A7D75] focus:outline-none focus:border-[#DEC1AF] transition-colors font-mono leading-relaxed resize-y"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#D1C7BD] uppercase tracking-wider mb-1.5">
                Tags
              </label>
              <div className="flex items-center gap-2 mb-2">
                <input
                  type="text"
                  placeholder="Add tag (e.g. Next.js, API, Copy)..."
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddTag();
                    }
                  }}
                  className="flex-1 bg-[#1C1B1D] border border-white/10 rounded-xl px-3 py-1.5 text-xs text-white placeholder-[#8A7D75] focus:outline-none focus:border-[#DEC1AF]"
                />
                <button
                  type="button"
                  onClick={handleAddTag}
                  className="px-3 py-1.5 bg-[#252427] hover:bg-[#2E2D32] text-xs font-semibold text-white rounded-xl border border-white/10 cursor-pointer"
                >
                  Add Tag
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {tags.map((t) => (
                  <span
                    key={t}
                    className="inline-flex items-center gap-1 text-[11px] bg-[#1C1B1D] border border-white/10 text-[#DEC1AF] px-2.5 py-0.5 rounded-lg"
                  >
                    #{t}
                    <button
                      type="button"
                      onClick={() => handleRemoveTag(t)}
                      className="hover:text-rose-400 ml-1 cursor-pointer"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>

            {/* Actions */}
            <div className="pt-3 border-t border-white/5 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-[#D1C7BD] hover:text-white hover:bg-white/5 border border-white/10 transition-all cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-semibold bg-[#3D2B1F] hover:bg-[#5E4634] text-[#DEC1AF] border border-[#5E4634] shadow-md transition-all cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Save to Library</span>
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
