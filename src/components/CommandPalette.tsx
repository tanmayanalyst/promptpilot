import React, { useState, useEffect, useRef } from 'react';
import { 
  Search, 
  Sparkles, 
  History, 
  LayoutTemplate, 
  FileEdit, 
  Star, 
  Settings, 
  HelpCircle, 
  Info,
  Code, 
  Layers, 
  Zap, 
  X, 
  ArrowRight,
  ShieldCheck,
  Check
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { NavigationTab, CategoryType, ModelType } from '../types';

interface CommandItem {
  id: string;
  title: string;
  subtitle: string;
  category: 'Go to' | 'Actions' | 'Samples';
  icon: any;
  action: () => void;
}

export const CommandPalette: React.FC<{ isOpen: boolean; onClose: () => void }> = ({ isOpen, onClose }) => {
  const { setActiveTab, openOptimizerWithText, showToast } = useApp();
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  const commands: CommandItem[] = [
    // Go to
    {
      id: 'nav-optimize',
      title: 'Studio',
      subtitle: 'Open the prompt engineering & optimization studio',
      category: 'Go to',
      icon: Sparkles,
      action: () => {
        setActiveTab('optimize');
        onClose();
      },
    },
    {
      id: 'nav-history',
      title: 'History',
      subtitle: 'View, compare, and export past prompts',
      category: 'Go to',
      icon: History,
      action: () => {
        setActiveTab('history');
        onClose();
      },
    },
    {
      id: 'nav-templates',
      title: 'Templates',
      subtitle: 'Browse reusable prompt scaffolds with variables',
      category: 'Go to',
      icon: LayoutTemplate,
      action: () => {
        setActiveTab('templates');
        onClose();
      },
    },
    {
      id: 'nav-drafts',
      title: 'Drafts',
      subtitle: 'Resume unsaved prompt engineering drafts',
      category: 'Go to',
      icon: FileEdit,
      action: () => {
        setActiveTab('drafts');
        onClose();
      },
    },
    {
      id: 'nav-favorites',
      title: 'Favorites',
      subtitle: 'Access starred high-performing prompts',
      category: 'Go to',
      icon: Star,
      action: () => {
        setActiveTab('favorites');
        onClose();
      },
    },
    {
      id: 'nav-settings',
      title: 'Settings',
      subtitle: 'Configure multi-provider API keys and defaults',
      category: 'Go to',
      icon: Settings,
      action: () => {
        setActiveTab('settings');
        onClose();
      },
    },
    {
      id: 'nav-about',
      title: 'About',
      subtitle: 'About PromptPilot and developer Tanmay Thakur',
      category: 'Go to',
      icon: Info,
      action: () => {
        setActiveTab('about');
        onClose();
      },
    },

    // Samples
    {
      id: 'sample-python-csv',
      title: 'Python Web Scraper',
      subtitle: 'High-performance Python data scraper prompt',
      category: 'Samples',
      icon: Code,
      action: () => {
        openOptimizerWithText(
          'Write a production-grade Python script to scrape product listings from an e-commerce catalog, handle rate limiting, exponential backoff retries, and export to CSV with headers.',
          'Coding',
          'Gemini 3.7 Flash'
        );
        onClose();
      },
    },
    {
      id: 'sample-saas-launch',
      title: 'B2B SaaS Launch Campaign',
      subtitle: 'Multi-channel email sequence and marketing copy',
      category: 'Samples',
      icon: Zap,
      action: () => {
        openOptimizerWithText(
          'Create a 4-part multi-channel launch campaign for a B2B SaaS analytics tool targeting VP of Engineering, with email sequences, value hooks, and objection handling.',
          'Marketing',
          'GPT-4o'
        );
        onClose();
      },
    },
    {
      id: 'sample-sql-churn',
      title: 'SQL Churn Cohort Analysis',
      subtitle: 'Complex cohort retention queries and churn indicators',
      category: 'Samples',
      icon: Layers,
      action: () => {
        openOptimizerWithText(
          'Analyze user churn cohort data from monthly subscription metrics and provide BigQuery SQL queries to identify early risk churn factors with rolling 30-day windows.',
          'Data',
          'Claude 3.5 Sonnet'
        );
        onClose();
      },
    },
  ];

  const filtered = commands.filter((cmd) => {
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return cmd.title.toLowerCase().includes(q) || cmd.subtitle.toLowerCase().includes(q) || cmd.category.toLowerCase().includes(q);
  });

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % Math.max(1, filtered.length));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + filtered.length) % Math.max(1, filtered.length));
    } else if (e.key === 'Enter' && filtered[selectedIndex]) {
      e.preventDefault();
      filtered[selectedIndex].action();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-start justify-center pt-20 p-4 animate-in fade-in duration-150"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Command Palette"
    >
      <div
        className="bg-[#1C1B1D] border border-white/10 rounded-3xl w-full max-w-xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Header */}
        <div className="flex items-center px-4 py-3.5 border-b border-white/5 gap-3">
          <Search className="w-5 h-5 text-[#DEC1AF] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            onKeyDown={handleKeyDown}
            placeholder="Search or jump to..."
            className="flex-1 bg-transparent text-sm text-white placeholder-[#8A7D75] focus:outline-none focus:ring-0"
            aria-label="Search commands"
          />
          <kbd className="hidden sm:inline-block text-[10px] font-mono text-[#D1C7BD] bg-[#131315] border border-white/5 px-2 py-0.5 rounded-md">
            ESC
          </kbd>
        </div>

        {/* Command List */}
        <div className="max-h-80 overflow-y-auto p-2 space-y-1">
          {filtered.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#8A7D75]">
              No results.
            </div>
          ) : (
            filtered.map((cmd, idx) => {
              const Icon = cmd.icon;
              const isSelected = idx === selectedIndex;
              return (
                <button
                  key={cmd.id}
                  type="button"
                  onClick={cmd.action}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  className={`w-full flex items-center justify-between p-3 rounded-2xl text-left transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DEC1AF] ${
                    isSelected ? 'bg-[#252427] text-white shadow-sm' : 'text-[#D1C7BD] hover:bg-[#18181A]'
                  }`}
                  aria-label={cmd.title}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center border shadow-inner ${
                        isSelected ? 'bg-[#3D2B1F] border-[#5E4634] text-[#DEC1AF]' : 'bg-[#141416] border-white/5 text-[#D1C7BD]'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-white">{cmd.title}</div>
                      <div className="text-[10px] text-[#8A7D75]">{cmd.subtitle}</div>
                    </div>
                  </div>
                  <span className="text-[9px] uppercase font-mono px-2 py-0.5 rounded-md bg-[#131315] text-[#DEC1AF] border border-white/5">
                    {cmd.category}
                  </span>
                </button>
              );
            })
          )}
        </div>

        {/* Footer shortcuts */}
        <div className="px-4 py-2.5 bg-[#141416] border-t border-white/5 flex items-center justify-between text-[11px] text-[#8A7D75]">
          <div className="flex items-center gap-3">
            <span>↑↓ Navigate</span>
            <span>↵ Select</span>
          </div>
          <span>Esc Close</span>
        </div>
      </div>
    </div>
  );
};
