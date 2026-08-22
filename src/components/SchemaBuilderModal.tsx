import React, { useState } from 'react';
import { X, Plus, Trash2, Sparkles, Check, Copy, Code, FileText } from 'lucide-react';
import { useApp } from '../context/AppContext';

export interface SchemaProperty {
  name: string;
  type: 'string' | 'number' | 'boolean' | 'array' | 'object';
  description: string;
  required: boolean;
}

interface SchemaBuilderModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApplySchema: (schemaPromptString: string) => void;
}

export const SchemaBuilderModal: React.FC<SchemaBuilderModalProps> = ({
  isOpen,
  onClose,
  onApplySchema,
}) => {
  const { showToast, settings } = useApp();
  const [schemaName, setSchemaName] = useState('ResponsePayload');
  const [aiPrompt, setAiPrompt] = useState('');
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);
  const [properties, setProperties] = useState<SchemaProperty[]>([
    { name: 'summary', type: 'string', description: 'Concise executive summary of the response', required: true },
    { name: 'keyFindings', type: 'array', description: 'List of specific actionable points', required: true },
    { name: 'confidenceScore', type: 'number', description: 'Confidence index between 0.0 and 1.0', required: false },
  ]);

  if (!isOpen) return null;

  const handleAddProperty = () => {
    setProperties((prev) => [
      ...prev,
      { name: `field_${prev.length + 1}`, type: 'string', description: '', required: false },
    ]);
  };

  const handleRemoveProperty = (index: number) => {
    setProperties((prev) => prev.filter((_, i) => i !== index));
  };

  const handleUpdateProperty = (index: number, updated: Partial<SchemaProperty>) => {
    setProperties((prev) =>
      prev.map((prop, i) => (i === index ? { ...prop, ...updated } : prop))
    );
  };

  const handleGenerateWithAi = async () => {
    if (!aiPrompt.trim()) return;
    setIsGeneratingAi(true);
    try {
      const res = await fetch('/api/generate-schema', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          description: aiPrompt,
          apiKey: settings.apiKeys.google || undefined,
        }),
      });

      const data = await res.json();
      if (res.ok && data.schema?.properties) {
        setSchemaName(data.name || 'StructuredOutput');
        const generatedProps: SchemaProperty[] = Object.entries(data.schema.properties).map(
          ([k, v]: [string, any]) => ({
            name: k,
            type: v.type || 'string',
            description: v.description || '',
            required: (data.schema.required || []).includes(k),
          })
        );
        setProperties(generatedProps);
        showToast('JSON Schema generated with AI! ✨');
      } else {
        showToast(data.error || 'Failed to generate schema.');
      }
    } catch (e: any) {
      showToast(e.message || 'Error generating schema');
    } finally {
      setIsGeneratingAi(false);
    }
  };

  const buildFinalJsonSchema = () => {
    const requiredKeys = properties.filter((p) => p.required).map((p) => p.name);
    const propsObj: Record<string, any> = {};
    for (const p of properties) {
      propsObj[p.name] = {
        type: p.type,
        ...(p.description ? { description: p.description } : {}),
      };
    }

    return {
      type: 'object',
      properties: propsObj,
      required: requiredKeys,
    };
  };

  const handleApply = () => {
    const schema = buildFinalJsonSchema();
    const formattedDirective = `\n\n### MANDATORY STRUCTURED OUTPUT JSON SCHEMA:\nYou MUST respond with ONLY a single valid JSON object strictly matching this schema definition:\n\`\`\`json\n${JSON.stringify(schema, null, 2)}\n\`\`\``;
    onApplySchema(formattedDirective);
    showToast('Schema directives applied to prompt! 📐');
    onClose();
  };

  const liveSchema = buildFinalJsonSchema();

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-schema-title"
    >
      <div
        className="bg-[#1C1B1D] border border-white/10 rounded-3xl w-full max-w-4xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/5 bg-[#141416]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#3D2B1F] border border-[#5E4634] flex items-center justify-center text-[#DEC1AF]">
              <Code className="w-5 h-5" />
            </div>
            <div>
              <h3 id="modal-schema-title" className="text-sm font-bold text-white">
                Schema Designer
              </h3>
              <p className="text-[11px] text-[#8A7D75]">
                Define a JSON Schema for deterministic output.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close schema builder"
            className="p-1.5 text-[#D1C7BD] hover:text-white hover:bg-white/5 rounded-xl cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content Body: Split View */}
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
          {/* Left: Designer / Form */}
          <div className="lg:col-span-7 p-6 overflow-y-auto space-y-5 border-r border-white/5">
            {/* AI Assistant Generator */}
            <div className="bg-[#141416] border border-[#5E4634]/40 rounded-2xl p-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#DEC1AF]">
                <Sparkles className="w-4 h-4 text-[#DEC1AF]" />
                <span>AI Generate</span>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                  placeholder="Describe the data structure..."
                  className="flex-1 bg-[#1C1B1D] border border-white/10 rounded-xl px-3 py-2 text-xs text-white placeholder-[#8A7D75] focus:outline-none focus:border-[#DEC1AF]"
                />
                <button
                  type="button"
                  onClick={handleGenerateWithAi}
                  disabled={isGeneratingAi || !aiPrompt.trim()}
                  className="bg-[#DEC1AF] hover:bg-[#ebd5c8] text-[#28180D] px-3 py-2 rounded-xl text-xs font-semibold shrink-0 cursor-pointer disabled:opacity-50"
                >
                  {isGeneratingAi ? 'Generating...' : 'Generate'}
                </button>
              </div>
            </div>

            {/* Properties List */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-white">Manual</span>
                <button
                  type="button"
                  onClick={handleAddProperty}
                  className="inline-flex items-center gap-1 text-xs text-[#DEC1AF] hover:underline cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>+ Add Field</span>
                </button>
              </div>

              <div className="space-y-2.5">
                {properties.map((prop, idx) => (
                  <div
                    key={idx}
                    className="bg-[#141416] border border-white/5 rounded-xl p-3 space-y-2 text-xs"
                  >
                    <div className="grid grid-cols-12 gap-2 items-center">
                      <input
                        type="text"
                        value={prop.name}
                        onChange={(e) => handleUpdateProperty(idx, { name: e.target.value })}
                        placeholder="Field name"
                        className="col-span-5 bg-[#1C1B1D] border border-white/10 rounded-lg px-2.5 py-1.5 text-white font-mono text-xs focus:outline-none focus:border-[#DEC1AF]"
                      />

                      <select
                        value={prop.type}
                        onChange={(e) => handleUpdateProperty(idx, { type: e.target.value as any })}
                        className="col-span-4 bg-[#1C1B1D] border border-white/10 rounded-lg px-2 py-1.5 text-white text-xs"
                      >
                        <option value="string">string</option>
                        <option value="number">number</option>
                        <option value="boolean">boolean</option>
                        <option value="array">array</option>
                        <option value="object">object</option>
                      </select>

                      <label className="col-span-2 flex items-center gap-1.5 text-[11px] text-[#D1C7BD] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={prop.required}
                          onChange={(e) => handleUpdateProperty(idx, { required: e.target.checked })}
                          className="accent-[#DEC1AF]"
                        />
                        <span>Req</span>
                      </label>

                      <button
                        type="button"
                        onClick={() => handleRemoveProperty(idx)}
                        className="col-span-1 text-[#8A7D75] hover:text-rose-400 p-1 rounded transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <input
                      type="text"
                      value={prop.description}
                      onChange={(e) => handleUpdateProperty(idx, { description: e.target.value })}
                      placeholder="Property description / semantics..."
                      className="w-full bg-[#1C1B1D] border border-white/10 rounded-lg px-2.5 py-1 text-[11px] text-[#D1C7BD] placeholder-[#8A7D75] focus:outline-none focus:border-[#DEC1AF]"
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Live Schema Code Preview */}
          <div className="lg:col-span-5 p-6 bg-[#0E0E10] flex flex-col justify-between overflow-hidden">
            <div className="space-y-2 flex-1 overflow-hidden flex flex-col">
              <span className="text-xs font-semibold text-[#D1C7BD] uppercase tracking-wider">
                JSON Schema
              </span>
              <pre className="flex-1 text-[11px] font-mono text-[#DEC1AF] bg-[#141416] p-4 rounded-2xl border border-white/5 overflow-y-auto leading-relaxed">
                <code>{JSON.stringify(liveSchema, null, 2)}</code>
              </pre>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-white/5 bg-[#141416]">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-medium text-[#D1C7BD] hover:text-white bg-[#252427] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleApply}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[#DEC1AF] hover:bg-[#ebd5c8] text-[#28180D] transition-all cursor-pointer shadow-md"
          >
            <Check className="w-3.5 h-3.5" />
            <span>Apply</span>
          </button>
        </div>
      </div>
    </div>
  );
};
