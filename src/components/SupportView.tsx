import React from 'react';
import { BookOpen, Cpu, Shield, Sparkles, Terminal, CheckCircle2, Zap } from 'lucide-react';

export const SupportView: React.FC = () => {
  return (
    <div className="flex-1 min-h-screen bg-[#09090B] text-[#EDEDF0] p-5 sm:p-8 lg:p-10 overflow-y-auto space-y-7 transition-colors duration-200">
      <div>
        <h1 className="text-3xl lg:text-4xl font-bold tracking-tight text-white mb-2">
          Docs
        </h1>
        <p className="text-sm lg:text-base text-[#9B8E87] max-w-2xl font-normal">
          Prompt engineering, done right.
        </p>
      </div>

      {/* Grid of Guide Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Topic 1 */}
        <div className="bg-[#131315] border border-white/5 rounded-2xl p-6 space-y-3 shadow-xl">
          <div className="flex items-center gap-2.5 text-[#DEC1AF]">
            <Sparkles className="w-5 h-5" />
            <h3 className="font-bold text-base text-white">Anatomy of a Prompt</h3>
          </div>
          <p className="text-xs text-[#D2C4BC] leading-relaxed">
            Role, context, schema, examples.
          </p>
        </div>

        {/* Topic 2 */}
        <div className="bg-[#131315] border border-white/5 rounded-2xl p-6 space-y-3 shadow-xl">
          <div className="flex items-center gap-2.5 text-[#DEC1AF]">
            <Cpu className="w-5 h-5" />
            <h3 className="font-bold text-base text-white">Chain-of-Thought</h3>
          </div>
          <p className="text-xs text-[#D2C4BC] leading-relaxed">
            Step-by-step reasoning before the answer.
          </p>
        </div>

        {/* Topic 3 */}
        <div className="bg-[#131315] border border-white/5 rounded-2xl p-6 space-y-3 shadow-xl">
          <div className="flex items-center gap-2.5 text-[#DEC1AF]">
            <Terminal className="w-5 h-5" />
            <h3 className="font-bold text-base text-white">JSON Schema</h3>
          </div>
          <p className="text-xs text-[#D2C4BC] leading-relaxed">
            Lock output format with strict schemas.
          </p>
        </div>

        {/* Topic 4 */}
        <div className="bg-[#131315] border border-white/5 rounded-2xl p-6 space-y-3 shadow-xl">
          <div className="flex items-center gap-2.5 text-[#DEC1AF]">
            <Shield className="w-5 h-5" />
            <h3 className="font-bold text-base text-white">Jailbreak Defense</h3>
          </div>
          <p className="text-xs text-[#D2C4BC] leading-relaxed">
            Defend against injection and leaks.
          </p>
        </div>
      </div>
    </div>
  );
};
