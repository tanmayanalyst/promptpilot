import React, { useState, useEffect } from 'react';
import { X, Copy, Check, Download, Terminal, Code, FileCode } from 'lucide-react';
import { useApp } from '../context/AppContext';

interface CodeExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  prompt: string;
  systemPrompt?: string;
  model?: string;
  temperature?: number;
  maxTokens?: number;
}

type TabType = 'python-genai' | 'python-langchain' | 'typescript-genai' | 'curl';

export const CodeExportModal: React.FC<CodeExportModalProps> = ({
  isOpen,
  onClose,
  prompt,
  systemPrompt,
  model = 'Gemini 3.7 Flash',
  temperature = 0.2,
  maxTokens = 2048,
}) => {
  const { showToast } = useApp();
  const [activeTab, setActiveTab] = useState<TabType>('python-genai');
  const [snippets, setSnippets] = useState<Record<TabType, string>>({
    'python-genai': '',
    'python-langchain': '',
    'typescript-genai': '',
    curl: '',
  });
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen && prompt) {
      setLoading(true);
      fetch('/api/export-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt,
          systemPrompt,
          model,
          temperature,
          maxTokens,
        }),
      })
        .then((res) => res.json())
        .then((data) => {
          if (data.snippets) {
            setSnippets(data.snippets);
          }
        })
        .catch((err) => console.error(err))
        .finally(() => setLoading(false));
    }
  }, [isOpen, prompt, systemPrompt, model, temperature, maxTokens]);

  if (!isOpen) return null;

  const currentCode = snippets[activeTab] || '// Loading snippet...';

  const handleCopy = () => {
    navigator.clipboard.writeText(currentCode);
    setCopied(true);
    showToast('Code snippet copied to clipboard! 📋');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const ext =
      activeTab === 'typescript-genai' ? 'ts' : activeTab === 'curl' ? 'sh' : 'py';
    const blob = new Blob([currentCode], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `promptpilot_${activeTab}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Downloaded promptpilot_${activeTab}.${ext}`);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-code-export-title"
    >
      <div
        className="bg-[#1C1B1D] border border-white/10 rounded-3xl w-full max-w-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/5 bg-[#141416]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#3D2B1F] border border-[#5E4634] flex items-center justify-center text-[#DEC1AF]">
              <Code className="w-5 h-5" />
            </div>
            <div>
              <h3 id="modal-code-export-title" className="text-sm font-bold text-white">
                Export Code
              </h3>
              <p className="text-[11px] text-[#8A7D75]">
                Ready-to-run snippets, pre-configured.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close export dialog"
            className="p-1.5 text-[#D1C7BD] hover:text-white hover:bg-white/5 rounded-xl cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Selection */}
        <div className="flex items-center px-6 pt-3 gap-2 border-b border-white/5 bg-[#141416] overflow-x-auto">
          {[
            { id: 'python-genai', label: 'Python (GenAI)' },
            { id: 'python-langchain', label: 'Python (LangChain)' },
            { id: 'typescript-genai', label: 'TypeScript' },
            { id: 'curl', label: 'cURL' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as TabType)}
              className={`px-3.5 py-2 text-xs font-semibold rounded-t-xl transition-all cursor-pointer whitespace-nowrap border-b-2 ${
                activeTab === tab.id
                  ? 'border-[#DEC1AF] text-[#DEC1AF] bg-[#1C1B1D]'
                  : 'border-transparent text-[#8A7D75] hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Code Preview Area */}
        <div className="flex-1 p-6 overflow-y-auto bg-[#0E0E10]">
          <pre className="text-xs font-mono text-[#E5E1E4] leading-relaxed overflow-x-auto p-4 bg-[#141416] rounded-2xl border border-white/5 selection:bg-[#5E4634]">
            <code>{currentCode}</code>
          </pre>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-white/5 bg-[#141416]">
          <span className="text-[11px] text-[#8A7D75]">
            Set <code className="text-[#DEC1AF]">GEMINI_API_KEY</code> environment variable in your production host.
          </span>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium text-[#D1C7BD] hover:text-white bg-[#252427] hover:bg-[#2E2D30] border border-white/10 transition-all cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download</span>
            </button>

            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[#DEC1AF] hover:bg-[#ebd5c8] text-[#28180D] transition-all cursor-pointer shadow-md"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-950" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-[#28180D]" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
